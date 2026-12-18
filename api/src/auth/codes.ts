import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import type { FastifyBaseLogger } from "fastify";
import { prisma } from "../db.js";
import type { Locale } from "../content/structure.js";
import { codeMessage, type Purpose } from "../notify/messages.js";
import { deliver } from "../notify/deliver.js";
import type { Identifier } from "./identifier.js";

const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
/** Wait this long before another code to the same contact. */
export const RESEND_AFTER_S = 60;
/** At most this many codes per user and purpose per hour. */
const MAX_PER_HOUR = 5;
/** At most this many SMS codes an hour for the whole site (SMS_PER_HOUR in .env) */
const SMS_PER_HOUR = Number(process.env.SMS_PER_HOUR) || 200;

const hashCode = (target: string, code: string) => createHash("sha256").update(`${target}:${code}`).digest();

export class CodeError extends Error {
  constructor(
    public readonly key: "too_soon" | "too_many" | "code_invalid" | "code_expired" | "delivery_failed",
    public readonly retryAfter?: number,
  ) {
    super(key);
  }
}

/** Creates a 6-digit code, replaces earlier ones for the same purpose, and sends it. */
export async function sendCode(opts: {
  userId: number;
  purpose: Purpose;
  to: Identifier;
  locale: Locale;
  log: FastifyBaseLogger;
}) {
  const { userId, purpose, to, locale, log } = opts;
  const now = Date.now();

  const last = await prisma.verificationCode.findFirst({
    where: { userId, purpose, target: to.value },
    orderBy: { createdAt: "desc" },
  });
  if (last) {
    const wait = Math.ceil((last.createdAt.getTime() + RESEND_AFTER_S * 1000 - now) / 1000);
    if (wait > 0) throw new CodeError("too_soon", wait);
  }
  const recent = await prisma.verificationCode.count({
    where: { userId, purpose, createdAt: { gt: new Date(now - 60 * 60 * 1000) } },
  });
  if (recent >= MAX_PER_HOUR) throw new CodeError("too_many");
  // Paid SMS: a cap for the whole site, so a script registering random numbers can't run up
  // the bill. Email codes are free and are not counted.
  if (to.kind === "phone") {
    const sms = await prisma.verificationCode.count({
      where: { target: { startsWith: "+" }, createdAt: { gt: new Date(now - 60 * 60 * 1000) } },
    });
    if (sms >= SMS_PER_HOUR) throw new CodeError("too_many");
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await prisma.$transaction([
    prisma.verificationCode.updateMany({
      where: { userId, purpose, consumedAt: null },
      data: { consumedAt: new Date(now) },
    }),
    prisma.verificationCode.create({
      data: {
        userId,
        purpose,
        target: to.value,
        codeHash: hashCode(to.value, code).toString("hex"),
        expiresAt: new Date(now + CODE_TTL_MS),
      },
    }),
  ]);

  try {
    await deliver(to, codeMessage(locale, purpose, code), log);
  } catch (err) {
    log.error({ err }, "code delivery failed");
    throw new CodeError("delivery_failed");
  }
}

/** Checks a code and uses it up. Throws CodeError when it is wrong, expired or tried too often. */
export async function consumeCode(opts: { userId: number; purpose: Purpose; target: string; code: unknown }) {
  const { userId, purpose, target } = opts;
  const code = typeof opts.code === "string" ? opts.code.replace(/\D/g, "") : "";

  const row = await prisma.verificationCode.findFirst({
    where: { userId, purpose, target, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!row || row.expiresAt.getTime() < Date.now()) throw new CodeError("code_expired");
  // Take an attempt in one statement that also checks the limit: requests sent all at once
  // can't each read "0 attempts so far" and all get a guess
  const { count } = await prisma.verificationCode.updateMany({
    where: { id: row.id, consumedAt: null, attempts: { lt: MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (count === 0) throw new CodeError("code_expired");

  const ok = code.length === 6 && timingSafeEqual(hashCode(target, code), Buffer.from(row.codeHash, "hex"));
  if (!ok) {
    const now = await prisma.verificationCode.findUnique({ where: { id: row.id }, select: { attempts: true } });
    throw new CodeError((now?.attempts ?? MAX_ATTEMPTS) >= MAX_ATTEMPTS ? "code_expired" : "code_invalid");
  }

  // Used once: of two right answers sent together only one gets through
  const used = await prisma.verificationCode.updateMany({
    where: { id: row.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  if (used.count === 0) throw new CodeError("code_expired");
}
