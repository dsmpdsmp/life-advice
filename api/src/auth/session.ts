import { createHash, randomBytes } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import { prisma } from "../db.js";
import type { User } from "../generated/prisma/client.js";

export const SESSION_COOKIE = "la_session";
const DAY = 24 * 60 * 60 * 1000;
const SESSION_DAYS = 30;
/** A session used after this many days left gets extended back to the full term. */
const RENEW_BELOW_DAYS = 15;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

function cookieOptions(expires: Date) {
  return {
    path: "/",
    httpOnly: true,
    sameSite: "lax" as const,
    // Set COOKIE_SECURE=true when the site is served over HTTPS (e.g. through Cloudflare Tunnel)
    secure: process.env.COOKIE_SECURE === "true",
    expires,
  };
}

/** Signs the browser in: stores a session and sets the cookie. */
export async function startSession(reply: FastifyReply, userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY);
  await prisma.session.create({ data: { id: sha256(token), userId, expiresAt } });
  reply.setCookie(SESSION_COOKIE, token, cookieOptions(expiresAt));
}

export async function endSession(req: FastifyRequest, reply: FastifyReply) {
  const token = req.cookies[SESSION_COOKIE];
  if (token) await prisma.session.deleteMany({ where: { id: sha256(token) } });
  reply.clearCookie(SESSION_COOKIE, { path: "/" });
}

/** Signs the user out everywhere except, optionally, the current browser. */
export async function endOtherSessions(userId: number, req?: FastifyRequest) {
  const token = req?.cookies[SESSION_COOKIE];
  await prisma.session.deleteMany({ where: { userId, ...(token ? { id: { not: sha256(token) } } : {}) } });
}

/** The signed-in user, or null. Extends sessions that are in use. */
export async function currentUser(req: FastifyRequest, reply: FastifyReply): Promise<User | null> {
  const token = req.cookies[SESSION_COOKIE];
  if (!token) return null;
  const session = await prisma.session.findUnique({ where: { id: sha256(token) }, include: { user: true } });
  if (!session) {
    reply.clearCookie(SESSION_COOKIE, { path: "/" });
    return null;
  }
  const left = session.expiresAt.getTime() - Date.now();
  if (left <= 0 || session.user.blockedAt) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    reply.clearCookie(SESSION_COOKIE, { path: "/" });
    return null;
  }
  if (left < RENEW_BELOW_DAYS * DAY) {
    const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY);
    await prisma.session.update({ where: { id: session.id }, data: { expiresAt } });
    reply.setCookie(SESSION_COOKIE, token, cookieOptions(expiresAt));
  }
  return session.user;
}

/** For routes that need an account: answers 401 and returns null when signed out. */
export async function requireUser(req: FastifyRequest, reply: FastifyReply): Promise<User | null> {
  const user = await currentUser(req, reply);
  if (!user) reply.code(401).send({ error: "unauthorized" });
  return user;
}

/** For the admin panel: 401 when signed out, 403 for everyone but admins. */
export async function requireAdmin(req: FastifyRequest, reply: FastifyReply): Promise<User | null> {
  const user = await requireUser(req, reply);
  if (!user) return null;
  if (user.role !== "admin") {
    reply.code(403).send({ error: "forbidden" });
    return null;
  }
  return user;
}

/** What the site gets to see about the signed-in user. */
export function publicUser(u: User) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    emailVerified: !!u.emailVerifiedAt,
    phoneVerified: !!u.phoneVerifiedAt,
    locale: u.locale,
    role: u.role,
    createdAt: u.createdAt,
  };
}
