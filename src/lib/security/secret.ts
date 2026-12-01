import "server-only";
import { createHmac } from "crypto";

let warned = false;
export function appSecret() {
  const s = process.env.APP_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production")
    throw new Error("APP_SECRET липсва или е по-къс от 32 символа");
  if (!warned) {
    console.warn("[security] APP_SECRET не е зададен — използвам временен ключ за разработка");
    warned = true;
  }
  return "dev-only-secret-change-me-dev-only-secret";
}

export const hmac = (value: string) => createHmac("sha256", appSecret()).update(value).digest("base64url");

// Публичен токен на поръчка: детерминиран от id + тайна → може да се възстанови при повторена заявка,
// но не може да се отгатне. В базата се пази само sha256 хешът му.
export const orderToken = (orderId: string) => hmac(`order:${orderId}`).slice(0, 32);
