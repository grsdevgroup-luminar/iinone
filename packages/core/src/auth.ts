import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { CODE_LENGTH, CODE_MINUTES } from "./sign-in-code.ts";

/**
 * Sign-in codes and session tokens, on the standard library alone. Pure: no
 * database, no request — the I/O half is the API's auth module.
 */

const KEYLEN = 64;

/** Wrong guesses one code survives. */
export const CODE_ATTEMPTS = 5;

const derive = (code: string, salt: string) =>
  new Promise<Buffer>((res, rej) => scrypt(code, salt, KEYLEN, (e, k) => (e ? rej(e) : res(k))));

export const mintCode = () => String(randomInt(10 ** CODE_LENGTH)).padStart(CODE_LENGTH, "0");

/** People paste codes with spaces or a dash in the middle. */
export const cleanCode = (typed: string) => typed.replace(/[\s-]/g, "");

/** `salt:hash`, both hex. Slow and salted, because six digits fall to a fast hash instantly. */
export async function hashCode(code: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(code, salt)).toString("hex")}`;
}

export async function verifyCode(code: string, stored: string) {
  const [salt, hex] = stored.split(":");
  if (!salt || !hex) return false;
  const expected = Buffer.from(hex, "hex");
  const actual = await derive(code, salt);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Only the hash is stored, so a database read cannot mint a cookie. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function mintToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

const TTL_MS = { SESSION: 30 * 864e5, CODE: CODE_MINUTES * 60_000 } as const;

export const tokenExpiry = (kind: keyof typeof TTL_MS, now = new Date()) =>
  new Date(now.getTime() + TTL_MS[kind]);
