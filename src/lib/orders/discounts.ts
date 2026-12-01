import "server-only";
import type { Db } from "@/lib/db/client";
import type { DiscountRule } from "@/lib/pricing";

export type DiscountLookup = { rule: DiscountRule; id: string } | { error: string };

export async function findDiscount(db: Db, rawCode: string, phone: string | null, lock = false): Promise<DiscountLookup> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { error: "Въведете код" };
  const rows = lock
    ? await db`select * from discount_codes where code = ${code} for update`
    : await db`select * from discount_codes where code = ${code}`;
  const d = rows[0];
  if (!d || !d.active) return { error: "Невалиден код" };
  const now = Date.now();
  if (d.starts_at && new Date(d.starts_at as string).getTime() > now) return { error: "Кодът още не е активен" };
  if (d.ends_at && new Date(d.ends_at as string).getTime() < now) return { error: "Кодът е изтекъл" };
  if (d.usage_limit !== null && (d.used_count as number) >= (d.usage_limit as number)) return { error: "Кодът вече е използван" };
  if (phone && d.per_customer_limit !== null) {
    const [{ n }] = await db`select count(*)::int as n from discount_redemptions where code_id = ${d.id as string} and customer_phone = ${phone}`;
    if ((n as number) >= (d.per_customer_limit as number)) return { error: "Вече сте използвали този код" };
  }
  return {
    id: d.id as string,
    rule: {
      code,
      kind: d.kind as "percent" | "fixed",
      value: d.value as number,
      minOrderMinor: d.min_order_minor as number,
      allowedOfferCodes: (d.allowed_offer_codes as string[] | null) ?? null,
    },
  };
}

export const discountLabel = (r: DiscountRule) => (r.kind === "percent" ? `−${r.value}%` : `−${(r.value / 100).toFixed(2).replace(".", ",")} €`);
