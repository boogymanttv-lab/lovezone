import { NextResponse } from "next/server";
import { hasDb, sql, withTimeout } from "@/lib/db/client";

export const dynamic = "force-dynamic";

// Проверка на връзката с базата (без тайни данни в отговора).
// /api/health?full=1 мери поотделно заявките, които правят страниците, и показва вида на връзката.
export async function GET(req: Request) {
  const started = Date.now();
  if (!hasDb()) return NextResponse.json({ db: "not_configured" }, { status: 503 });
  const full = new URL(req.url).searchParams.has("full");
  const u = new URL(process.env.DATABASE_URL!);
  const conn = { host: u.hostname.replace(/^[^.]+\./, "*."), port: u.port || "5432", region: process.env.VERCEL_REGION ?? null };
  const timings: Record<string, number | string> = {};
  const time = async (name: string, q: () => PromiseLike<unknown>) => {
    const t = Date.now();
    try {
      await withTimeout(q(), 6000);
      timings[name] = Date.now() - t;
    } catch (e) {
      timings[name] = `ГРЕШКА след ${Date.now() - t}ms: ${(e as { code?: string }).code ?? (e as Error).message}`;
    }
  };
  const db = sql();
  await time("select_1", () => db`select 1`);
  if (full) {
    await time("statement_timeout", () => db`show statement_timeout`.then((r) => (timings.statement_timeout_value = String(r[0]?.statement_timeout))));
    for (const [name, q] of [
      ["products", () => db`select id from products where active order by created_at limit 1`],
      ["product_offers", () => db`select id from product_offers limit 10`],
      ["inventory", () => db`select stock from inventory limit 1`],
      ["site_settings", () => db`select key from site_settings`],
      ["content_blocks", () => db`select key from content_blocks`],
      ["reviews", () => db`select id from reviews limit 30`],
      ["page_seo", () => db`select path from page_seo`],
      ["blog_posts", () => db`select id from blog_posts limit 30`],
    ] as const)
      await time(name, q);
    const t = Date.now();
    try {
      await withTimeout(
        Promise.all([db`select key from site_settings`, db`select key from content_blocks`, db`select id from reviews limit 30`, db`select path from page_seo`, db`select id from product_offers limit 10`]),
        6000,
      );
      timings.parallel_5 = Date.now() - t;
    } catch (e) {
      timings.parallel_5 = `ГРЕШКА след ${Date.now() - t}ms: ${(e as { code?: string }).code ?? (e as Error).message}`;
    }
  }
  const failed = Object.values(timings).some((v) => typeof v === "string" && v.startsWith("ГРЕШКА"));
  return NextResponse.json({ db: failed ? "failed" : "ok", ms: Date.now() - started, ...(full ? { conn, timings } : {}) }, { status: failed ? 503 : 200 });
}
