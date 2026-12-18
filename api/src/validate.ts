/*
 * Shared input checks.
 *
 * SQL injection: every database call goes through Prisma, which sends values as query
 * parameters, so no input can change an SQL statement. There is no raw SQL in the code
 * ($queryRaw / $executeRaw), and there should never be raw SQL built from strings.
 *
 * XSS: the site renders all text through React, which escapes it, and nothing uses
 * dangerouslySetInnerHTML. On top of that the server stores only clean text: no control
 * or invisible characters (zero-width, right-to-left overrides) that could disguise
 * what a text really says, and nginx sends a strict Content-Security-Policy.
 *
 * These helpers make sure every value has the expected type and shape before it is used.
 */

// Control characters (except tab and newlines, handled separately), zero-width characters,
// bidirectional overrides and the byte-order mark.
const INVISIBLE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F­​-‏‪-‮⁠-⁤⁦-⁩﻿]/g;

/** One line of text: trimmed, NFC-normalized, invisible characters removed, line breaks become spaces. */
export function cleanLine(v: unknown): string {
  if (typeof v !== "string") return "";
  return v
    .normalize("NFC")
    .replace(INVISIBLE, "")
    .replace(/[\t\r\n]+/g, " ")
    .replace(/ {2,}/g, " ")
    .trim();
}

/** A positive integer id from a URL part like "12". Rejects "1e3", "0x1f", " 12", "-1". */
export function positiveInt(raw: unknown): number | null {
  if (typeof raw === "number") return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
  if (typeof raw !== "string" || !/^[1-9]\d{0,8}$/.test(raw)) return null;
  return Number(raw);
}

/** A number from the query string, clamped to [min, max]; the default when missing or bad. */
export function queryInt(raw: unknown, fallback: number, min: number, max: number): number {
  const n = typeof raw === "string" && /^\d{1,9}$/.test(raw) ? Number(raw) : fallback;
  return Math.min(Math.max(n, min), max);
}

/** A slug like "laundry" or "grease-stain". */
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+){0,9}$/;
export const isSlug = (v: unknown): v is string => typeof v === "string" && v.length <= 60 && SLUG_RE.test(v);

/** True for a plain JSON object (not an array, null or a primitive). */
export const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The picture type from a file's first bytes: JPEG, PNG or WebP; null for anything else. */
export function imageType(buf: Buffer): string | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}
