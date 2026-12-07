import nodemailer from "nodemailer";
import type { FastifyBaseLogger } from "fastify";
import type { Identifier } from "../auth/identifier.js";

/*
 * Delivery of one-time codes.
 *  - Email: any SMTP server (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM).
 *  - SMS: Mobizon (SMS_PROVIDER=mobizon, MOBIZON_API_KEY, optional MOBIZON_FROM).
 * A channel that isn't configured writes the code to the server log instead,
 * which is handy on your own PC and makes it obvious in production that setup is missing.
 */

const smtp = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    })
  : null;

const mobizonKey = process.env.SMS_PROVIDER === "mobizon" ? process.env.MOBIZON_API_KEY : undefined;

export const deliveryStatus = { email: !!smtp, sms: !!mobizonKey };

async function sendEmail(to: string, subject: string, text: string) {
  await smtp!.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
}

async function sendSms(phone: string, text: string) {
  // Mobizon wants digits only: "+77011234567" → "77011234567"
  const body = new URLSearchParams({ recipient: phone.replace(/^\+/, ""), text });
  if (process.env.MOBIZON_FROM) body.set("from", process.env.MOBIZON_FROM);
  const url = `https://api.mobizon.kz/service/message/sendSmsMessage?output=json&api=v1&apiKey=${encodeURIComponent(mobizonKey!)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(10_000),
  });
  const json = (await res.json().catch(() => null)) as { code?: number; message?: string; data?: { messageId?: number } } | null;
  if (json?.code !== 0 || !json.data?.messageId) {
    throw new Error(`Mobizon error ${json?.code ?? res.status}: ${json?.message ?? res.statusText}`);
  }
}

export async function deliver(
  to: Identifier,
  msg: { subject: string; text: string },
  log: FastifyBaseLogger,
): Promise<void> {
  if (to.kind === "email" && smtp) return sendEmail(to.value, msg.subject, msg.text);
  if (to.kind === "phone" && mobizonKey) return sendSms(to.value, msg.text);
  log.warn({ to: to.value }, `[no ${to.kind === "email" ? "SMTP" : "SMS"} configured] ${msg.text}`);
}
