import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "crypto";

export const randomToken = (bytes = 24) => randomBytes(bytes).toString("base64url");
export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

export function safeEqual(a: string, b: string) {
  const A = Buffer.from(a);
  const B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
}

// Код за следваща поръчка — без объркващи символи (0/O, 1/I)
export function friendlyCode(prefix = "LZ", len = 6) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(len);
  let s = "";
  for (let i = 0; i < len; i++) s += alphabet[bytes[i] % alphabet.length];
  return `${prefix}${s}`;
}
