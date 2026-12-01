import { hasDb, sql } from "@/lib/db/client";
import { guard, json } from "@/lib/security/api";
import { consentSchema } from "@/lib/validation";

export const runtime = "nodejs";

// Записва избора за бисквитки (версия на текста, време, категории) — без IP и без лични данни.
export async function POST(req: Request) {
  const blocked = await guard(req, "consent", 20, 60);
  if (blocked) return blocked;
  const p = consentSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ ok: false }, 400);
  if (hasDb())
    await sql()`insert into consent_records (consent_id, version, analytics, marketing)
      values (${p.data.consentId}, ${p.data.version}, ${p.data.analytics}, ${p.data.marketing})`.catch(() => {});
  return json({ ok: true });
}
