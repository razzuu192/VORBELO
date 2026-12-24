import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

// OWASP Password Storage Cheat Sheet: scrypt with N=2^17, r=8, p=1.
const PARAMS = { N: 2 ** 17, r: 8, p: 1 };
const KEY_LENGTH = 32;

function derive(password: string, salt: Buffer, params: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, { ...params, maxmem: 256 * 1024 * 1024 }, (e, key) => (e ? reject(e) : resolve(key))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, PARAMS);
  return ["scrypt", PARAMS.N, PARAMS.r, PARAMS.p, salt.toString("base64url"), key.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, N, r, p, salt, key] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !key) return false;
  const expected = Buffer.from(key, "base64url");
  const actual = await derive(password, Buffer.from(salt, "base64url"), { N: Number(N), r: Number(r), p: Number(p) });
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const COMMON = ["password", "parola", "qwerty", "azerty", "abcdef", "letmein", "welcome", "lingua", "vorbelo", "iloveyou", "admin"];

/** Rejects digits only, repeated patterns, padded common words and the person's own e-mail name. */
export function isCommonPassword(password: string, email: string): boolean {
  const p = password.toLowerCase();
  if (new Set(p).size < 5 || /^(.{1,4})\1+$/u.test(p) || /^\d+$/.test(p)) return true;
  const name = email.split("@")[0]!.toLowerCase();
  if (name.length >= 4 && p.includes(name)) return true;
  if (!COMMON.some((w) => p.includes(w))) return false;
  const rest = COMMON.reduce((s, w) => s.replaceAll(w, ""), p).replace(/[^\p{L}]+/gu, "");
  return rest.length < 4;
}
