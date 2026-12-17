import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { toLocale } from "./guides.js";
import { DEFAULT_LOCALE } from "../content/structure.js";
import { limits, findByIdentifier, sendCodeError } from "./auth.js";
import { hashPassword, isValidPassword, verifyPassword } from "../auth/password.js";
import { fieldOf, parseIdentifier, verifiedFieldOf } from "../auth/identifier.js";
import { currentUser, endOtherSessions, endSession, publicUser, requireUser } from "../auth/session.js";
import { consumeCode, RESEND_AFTER_S, sendCode } from "../auth/codes.js";
import { cleanLine, isSlug, positiveInt } from "../validate.js";

type Body = Record<string, unknown>;
const MAX_SAVED = 500;

const guideId = positiveInt;

export async function accountRoutes(app: FastifyInstance) {
  // ---- Profile ----

  app.get("/api/me", async (req, reply) => {
    const user = await currentUser(req, reply);
    return { user: user ? publicUser(user) : null };
  });

  app.patch<{ Body: Body }>("/api/me", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const b = req.body ?? {};
    const data: { name?: string | null; locale?: string } = {};
    if ("name" in b) {
      if (b.name !== null && typeof b.name !== "string") return reply.code(400).send({ error: "bad_request" });
      data.name = cleanLine(b.name).slice(0, 60) || null;
    }
    if (typeof b.locale === "string") data.locale = toLocale(b.locale);
    const updated = await prisma.user.update({ where: { id: user.id }, data });
    return { user: publicUser(updated) };
  });

  app.post<{ Body: Body }>("/api/me/password", { config: limits.login }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const { current, next } = req.body ?? {};
    if (typeof current !== "string" || !(await verifyPassword(current, user.passwordHash))) {
      return reply.code(403).send({ error: "wrong_password" });
    }
    if (!isValidPassword(next)) return reply.code(400).send({ error: "weak_password" });
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
    await endOtherSessions(user.id, req);
    return { ok: true };
  });

  /** Step 1 of adding or changing an email/phone: a code goes to the new contact. */
  app.post<{ Body: Body }>("/api/me/contact", { config: limits.code }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const id = parseIdentifier(req.body?.login);
    if (!id) return reply.code(400).send({ error: "invalid_login" });
    if (user[fieldOf(id)] === id.value) return reply.code(400).send({ error: "same_contact" });
    const owner = await findByIdentifier(id);
    if (owner) return reply.code(409).send({ error: "contact_taken" });
    try {
      await sendCode({ userId: user.id, purpose: "change", to: id, locale: toLocale(user.locale), log: req.log });
    } catch (err) {
      return sendCodeError(reply, err);
    }
    return { ok: true, resendAfter: RESEND_AFTER_S };
  });

  /** Step 2: the code proves the new contact; it replaces the old one of the same kind. */
  app.post<{ Body: Body }>("/api/me/contact/confirm", { config: limits.check }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const id = parseIdentifier(req.body?.login);
    if (!id) return reply.code(400).send({ error: "invalid_login" });
    try {
      await consumeCode({ userId: user.id, purpose: "change", target: id.value, code: req.body?.code });
    } catch (err) {
      return sendCodeError(reply, err);
    }
    try {
      const updated = await prisma.user.update({
        where: { id: user.id },
        data: { [fieldOf(id)]: id.value, [verifiedFieldOf(id)]: new Date() },
      });
      return { user: publicUser(updated) };
    } catch (err) {
      // Someone registered this contact between the two steps
      if ((err as { code?: string }).code === "P2002") return reply.code(409).send({ error: "contact_taken" });
      throw err;
    }
  });

  /** Removes the email or the phone, as long as a confirmed other one stays to sign in with. */
  app.delete<{ Body: Body }>("/api/me/contact", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const kind = req.body?.kind;
    if (kind !== "email" && kind !== "phone") return reply.code(400).send({ error: "bad_request" });
    const otherVerified = kind === "email" ? user.phone && user.phoneVerifiedAt : user.email && user.emailVerifiedAt;
    if (!otherVerified) return reply.code(400).send({ error: "last_contact" });
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: kind === "email" ? { email: null, emailVerifiedAt: null } : { phone: null, phoneVerifiedAt: null },
    });
    return { user: publicUser(updated) };
  });

  app.delete<{ Body: Body }>("/api/me", { config: limits.login }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const password = req.body?.password;
    if (typeof password !== "string" || !(await verifyPassword(password, user.passwordHash))) {
      return reply.code(403).send({ error: "wrong_password" });
    }
    await endSession(req, reply);
    // Sessions, codes, saved guides and progress go with it (onDelete: Cascade)
    await prisma.user.delete({ where: { id: user.id } });
    return { ok: true };
  });

  // ---- Saved guides ----

  const savedIds = async (userId: number) =>
    (
      await prisma.savedGuide.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, select: { guideId: true } })
    ).map((s) => s.guideId);

  app.get("/api/me/saved", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    return { ids: await savedIds(user.id) };
  });

  app.put<{ Params: { id: string } }>("/api/me/saved/:id", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const id = guideId(req.params.id);
    if (!id || !(await prisma.guide.findUnique({ where: { id }, select: { id: true } }))) {
      return reply.code(404).send({ error: "not_found" });
    }
    if ((await prisma.savedGuide.count({ where: { userId: user.id } })) >= MAX_SAVED) {
      return reply.code(400).send({ error: "too_many_saved" });
    }
    await prisma.savedGuide.upsert({
      where: { userId_guideId: { userId: user.id, guideId: id } },
      create: { userId: user.id, guideId: id },
      update: {},
    });
    return { ok: true };
  });

  app.delete<{ Params: { id: string } }>("/api/me/saved/:id", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const id = guideId(req.params.id);
    if (id) await prisma.savedGuide.deleteMany({ where: { userId: user.id, guideId: id } });
    return { ok: true };
  });

  /** After signing in: adds the guides saved in this browser to the account, returns the combined list. */
  app.post<{ Body: Body }>("/api/me/saved/merge", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const raw = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const ids = [...new Set(raw.slice(0, MAX_SAVED).map(positiveInt).filter((n): n is number => n !== null))];
    if (ids.length) {
      const existing = await prisma.guide.findMany({ where: { id: { in: ids } }, select: { id: true } });
      await prisma.savedGuide.createMany({
        data: existing.map((g) => ({ userId: user.id, guideId: g.id })),
        skipDuplicates: true,
      });
    }
    return { ids: await savedIds(user.id) };
  });

  // ---- Step progress ----

  // ---- Flat renovation plan: the stages marked done (their order lives in the site) ----

  app.get("/api/me/renovation", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    return { done: user.renovationDone ?? [] };
  });

  app.put<{ Body: Body }>("/api/me/renovation", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const raw = req.body?.done;
    if (!Array.isArray(raw)) return reply.code(400).send({ error: "bad_request" });
    const done = [...new Set(raw.slice(0, 100).filter(isSlug))];
    await prisma.user.update({ where: { id: user.id }, data: { renovationDone: done } });
    return { done };
  });

  app.get("/api/me/progress", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const rows = await prisma.stepProgress.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } });
    // Every language has the same steps, so any translation gives the count
    const texts = await prisma.guideTranslation.findMany({
      where: { guideId: { in: rows.map((r) => r.guideId) }, locale: DEFAULT_LOCALE },
      select: { guideId: true, steps: true },
    });
    const total = new Map(texts.map((t) => [t.guideId, t.steps.length]));
    return {
      progress: rows.map((r) => ({ guideId: r.guideId, done: r.done, total: total.get(r.guideId) ?? 0, updatedAt: r.updatedAt })),
    };
  });

  app.get<{ Params: { id: string } }>("/api/me/progress/:id", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const id = guideId(req.params.id);
    const row = id ? await prisma.stepProgress.findUnique({ where: { userId_guideId: { userId: user.id, guideId: id } } }) : null;
    return { done: row?.done ?? [] };
  });

  /** Stores which steps (0-based) are ticked; an empty list removes the record. */
  app.put<{ Params: { id: string }; Body: Body }>("/api/me/progress/:id", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const id = guideId(req.params.id);
    const tr = id
      ? await prisma.guideTranslation.findFirst({ where: { guideId: id }, select: { steps: true } })
      : null;
    if (!id || !tr) return reply.code(404).send({ error: "not_found" });
    const raw = req.body?.done;
    if (!Array.isArray(raw)) return reply.code(400).send({ error: "bad_request" });
    const done = [...new Set(raw.slice(0, 200))]
      .filter((n): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < tr.steps.length)
      .sort((a, b) => a - b);
    const key = { userId_guideId: { userId: user.id, guideId: id } };
    if (done.length === 0) {
      await prisma.stepProgress.deleteMany({ where: { userId: user.id, guideId: id } });
    } else {
      await prisma.stepProgress.upsert({ where: key, create: { userId: user.id, guideId: id, done }, update: { done } });
    }
    return { done };
  });
}
