import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";

// scrypt is built into Node: no native modules to compile in Docker.
const PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEY_LEN = 32;

function scrypt(password: string, salt: Buffer, len: number): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(password.normalize("NFKC"), salt, len, PARAMS, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;

export function isValidPassword(pw: unknown): pw is string {
  return typeof pw === "string" && pw.length >= PASSWORD_MIN && pw.length <= PASSWORD_MAX;
}

/** Returns "scrypt$<salt>$<hash>" (base64). */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, KEY_LEN);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = await scrypt(password, Buffer.from(salt, "base64"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/**
 * Checked against when nobody has the given login, so a wrong login takes
 * as long as a wrong password and doesn't reveal which accounts exist.
 */
export const DUMMY_HASH = await hashPassword(randomBytes(16).toString("hex"));
