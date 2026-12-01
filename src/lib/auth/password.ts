import "server-only";
import { randomBytes, scrypt as _scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;
const PARAMS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 64, PARAMS);
  return `scrypt$${PARAMS.N}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(pw: string, stored: string) {
  const [alg, n, salt, key] = stored.split("$");
  if (alg !== "scrypt") return false;
  const k = await scrypt(pw, Buffer.from(salt, "base64"), 64, { ...PARAMS, N: Number(n) });
  const expected = Buffer.from(key, "base64");
  return k.length === expected.length && timingSafeEqual(k, expected);
}

export function passwordProblem(pw: string): string | null {
  if (pw.length < 12) return "Паролата трябва да е поне 12 символа";
  if (!/[a-zа-я]/i.test(pw) || !/\d/.test(pw)) return "Паролата трябва да съдържа букви и цифри";
  return null;
}
