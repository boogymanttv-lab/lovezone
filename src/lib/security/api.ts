import "server-only";
import { NextResponse } from "next/server";
import { DbUnavailable } from "@/lib/db/client";
import { rateLimit } from "./rate-limit";
import { clientIp, sameOrigin } from "./request";

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function guard(req: Request, bucket: string, limit: number, windowSec: number) {
  if (!sameOrigin(req)) return json({ error: "Невалиден произход на заявката" }, 403);
  if (!(await rateLimit(`${bucket}:${clientIp(req)}`, limit, windowSec)))
    return json({ error: "Твърде много опити. Опитайте отново след малко." }, 429);
  return null;
}

export function serverError(e: unknown, label: string) {
  if (e instanceof DbUnavailable) return json({ error: "Магазинът още не е свързан с база данни." }, 503);
  // Без лични данни в логовете — само съобщението
  console.error(`[${label}]`, (e as Error)?.message ?? e);
  return json({ error: "Възникна грешка. Опитайте отново или се свържете с нас." }, 500);
}
