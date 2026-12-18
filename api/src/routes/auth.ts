import type { FastifyInstance, FastifyReply } from "fastify";
import { prisma } from "../db.js";
import { toLocale } from "./guides.js";
import { DUMMY_HASH, hashPassword, isValidPassword, verifyPassword } from "../auth/password.js";
import { fieldOf, parseIdentifier, verifiedFieldOf, type Identifier } from "../auth/identifier.js";
import { endSession, publicUser, requireUser, startSession } from "../auth/session.js";
import { CodeError, consumeCode, RESEND_AFTER_S, sendCode } from "../auth/codes.js";
import { cleanLine } from "../validate.js";
import type { User } from "../generated/prisma/client.js";

const MINUTE = 60 * 1000;
export const limits = {
  login: { rateLimit: { max: 10, timeWindow: MINUTE } },
  register: { rateLimit: { max: 5, timeWindow: MINUTE } },
  code: { rateLimit: { max: 5, timeWindow: 10 * MINUTE } },
  check: { rateLimit: { max: 20, timeWindow: 10 * MINUTE } },
};

export function findByIdentifier(id: Identifier) {
  return id.kind === "email"
    ? prisma.user.findUnique({ where: { email: id.value } })
    : prisma.user.findUnique({ where: { phone: id.value } });
}

/** Turns a CodeError into a 4xx answer; rethrows anything else. */
export function sendCodeError(reply: FastifyReply, err: unknown) {
  if (!(err instanceof CodeError)) throw err;
  const status = err.key === "delivery_failed" ? 502 : err.key === "too_soon" || err.key === "too_many" ? 429 : 400;
  return reply.code(status).send({ error: err.key, ...(err.retryAfter ? { retryAfter: err.retryAfter } : {}) });
}

/** The contact a verification code goes to: the one asked for, else the first unverified one. */
function unverifiedContact(user: User, kind?: unknown): Identifier | null {
  const email = user.email && !user.emailVerifiedAt ? ({ kind: "email", value: user.email } as const) : null;
  const phone = user.phone && !user.phoneVerifiedAt ? ({ kind: "phone", value: user.phone } as const) : null;
  if (kind === "email") return email;
  if (kind === "phone") return phone;
  return email ?? phone;
}

type Body = Record<string, unknown>;

/*
 * Failed sign-ins per login (email or phone), whoever sends them: after 10 wrong passwords in
 * 15 minutes that login waits until the window ends. Kept in memory (one API process); a
 * restart forgets it, which only gives an attacker a fresh 10 tries. "Forgot password" still
 * works meanwhile, so the owner can't be locked out by someone else.
 */
const LOGIN_FAILS = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; until: number }>();

function loginBlocked(key: string): number {
  const f = failures.get(key);
  if (!f) return 0;
  if (f.until <= Date.now()) {
    failures.delete(key);
    return 0;
  }
  return f.count >= LOGIN_FAILS ? Math.ceil((f.until - Date.now()) / 1000) : 0;
}

function loginFailed(key: string) {
  if (!key) return;
  const now = Date.now();
  const f = failures.get(key);
  if (f && f.until > now) f.count++;
  else failures.set(key, { count: 1, until: now + LOGIN_WINDOW_MS });
  // Logins that don't exist could fill memory: drop expired entries now and then
  if (failures.size > 50_000) for (const [k, v] of failures) if (v.until <= now) failures.delete(k);
}

const loginSucceeded = (key: string) => failures.delete(key);

export async function authRoutes(app: FastifyInstance) {
  app.post<{ Body: Body }>("/api/auth/register", { config: limits.register }, async (req, reply) => {
    const b = req.body ?? {};
    const id = parseIdentifier(b.login);
    if (!id) return reply.code(400).send({ error: "invalid_login" });
    if (!isValidPassword(b.password)) return reply.code(400).send({ error: "weak_password" });
    const name = cleanLine(b.name).slice(0, 60) || null;
    const locale = toLocale(typeof b.locale === "string" ? b.locale : undefined);

    // A contact that is taken stays taken, confirmed or not: registering it again must never
    // remove someone's account. Whoever really owns the contact gets in with "forgot password":
    // the code goes to that contact, and the reset signs everyone else out.
    if (await findByIdentifier(id)) return reply.code(409).send({ error: "already_registered" });

    const user = await prisma.user.create({
      data: { [fieldOf(id)]: id.value, passwordHash: await hashPassword(b.password), name, locale },
    });
    await startSession(reply, user.id);

    let codeSent = true;
    try {
      await sendCode({ userId: user.id, purpose: "verify", to: id, locale, log: req.log });
    } catch (err) {
      if (!(err instanceof CodeError)) throw err;
      codeSent = false;
    }
    return reply.code(201).send({ user: publicUser(user), codeSent, resendAfter: RESEND_AFTER_S });
  });

  app.post<{ Body: Body }>("/api/auth/login", { config: limits.login }, async (req, reply) => {
    const b = req.body ?? {};
    const id = parseIdentifier(b.login);
    const user = id ? await findByIdentifier(id) : null;
    const password = typeof b.password === "string" ? b.password.slice(0, 1000) : "";
    // Guessing one account's password from many addresses: the per-IP limit doesn't see it
    const key = id?.value ?? "";
    const wait = loginBlocked(key);
    if (wait) return reply.code(429).send({ error: "rate_limited", retryAfter: wait });
    // Always check a hash, so the answer takes as long whether or not the account exists.
    const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) {
      loginFailed(key);
      return reply.code(401).send({ error: "invalid_credentials" });
    }
    loginSucceeded(key);
    if (user.blockedAt) return reply.code(403).send({ error: "blocked" });
    await startSession(reply, user.id);
    return { user: publicUser(user) };
  });

  app.post("/api/auth/logout", async (req, reply) => {
    await endSession(req, reply);
    return { ok: true };
  });

  /** Sends (again) a code to the signed-in user's unconfirmed email or phone. */
  app.post<{ Body: Body }>("/api/auth/verify/send", { config: limits.code }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const to = unverifiedContact(user, req.body?.kind);
    if (!to) return reply.code(400).send({ error: "already_verified" });
    try {
      await sendCode({ userId: user.id, purpose: "verify", to, locale: toLocale(user.locale), log: req.log });
    } catch (err) {
      return sendCodeError(reply, err);
    }
    return { ok: true, resendAfter: RESEND_AFTER_S };
  });

  app.post<{ Body: Body }>("/api/auth/verify", { config: limits.check }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const to = unverifiedContact(user, req.body?.kind);
    if (!to) return reply.code(400).send({ error: "already_verified" });
    try {
      await consumeCode({ userId: user.id, purpose: "verify", target: to.value, code: req.body?.code });
    } catch (err) {
      return sendCodeError(reply, err);
    }
    const updated = await prisma.user.update({ where: { id: user.id }, data: { [verifiedFieldOf(to)]: new Date() } });
    return { user: publicUser(updated) };
  });

  /** Always answers ok, so it can't be used to find out who has an account. */
  app.post<{ Body: Body }>("/api/auth/reset/request", { config: limits.code }, async (req) => {
    const id = parseIdentifier(req.body?.login);
    const user = id ? await findByIdentifier(id) : null;
    if (id && user && !user.blockedAt) {
      const locale = toLocale(typeof req.body?.locale === "string" ? req.body.locale : user.locale);
      try {
        await sendCode({ userId: user.id, purpose: "reset", to: id, locale, log: req.log });
      } catch (err) {
        if (!(err instanceof CodeError)) throw err;
        req.log.warn({ userId: user.id, reason: err.key }, "reset code not sent");
      }
    }
    return { ok: true, resendAfter: RESEND_AFTER_S };
  });

  app.post<{ Body: Body }>("/api/auth/reset/confirm", { config: limits.check }, async (req, reply) => {
    const b = req.body ?? {};
    const id = parseIdentifier(b.login);
    if (!isValidPassword(b.password)) return reply.code(400).send({ error: "weak_password" });
    const user = id ? await findByIdentifier(id) : null;
    if (!id || !user || user.blockedAt) return reply.code(400).send({ error: "code_expired" });
    try {
      await consumeCode({ userId: user.id, purpose: "reset", target: id.value, code: b.code });
    } catch (err) {
      return sendCodeError(reply, err);
    }
    // The code proves the contact, so it counts as confirmed. Other devices are signed out.
    const [, updated] = await prisma.$transaction([
      prisma.session.deleteMany({ where: { userId: user.id } }),
      prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: await hashPassword(b.password),
          [verifiedFieldOf(id)]: user[verifiedFieldOf(id)] ?? new Date(),
        },
      }),
    ]);
    await startSession(reply, user.id);
    return { user: publicUser(updated) };
  });
}
