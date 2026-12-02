import { sql } from "@/lib/db/client";
import { allOffers, getStore } from "@/lib/content/store";
import { discountLabel, findDiscount } from "@/lib/orders/discounts";
import { discountFor, buildItems, PricingError } from "@/lib/pricing";
import { guard, json, serverError } from "@/lib/security/api";
import { normalizePhone } from "@/lib/validation/phone";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const blocked = await guard(req, "promo", 10, 60);
  if (blocked) return blocked;
  const b = (await req.json().catch(() => ({}))) as { code?: string; lines?: { code: string; qty: number }[]; phone?: string };
  try {
    const r = await findDiscount(sql(), String(b.code ?? "").slice(0, 40), b.phone ? normalizePhone(b.phone) : null);
    if ("error" in r) return json({ error: r.error }, 404);
    const store = await getStore();
    const items = buildItems(Array.isArray(b.lines) ? b.lines.slice(0, 10) : [], allOffers(store));
    const d = discountFor(items, r.rule);
    if (d.error) return json({ error: d.error }, 422);
    return json({ code: r.rule.code, label: discountLabel(r.rule), rule: r.rule });
  } catch (e) {
    if (e instanceof PricingError) return json({ error: e.message }, 422);
    return serverError(e, "promo");
  }
}
