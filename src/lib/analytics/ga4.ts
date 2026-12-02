import "server-only";
import { hasDb, sql } from "@/lib/db/client";
import { ensureKeys } from "@/lib/integrations/keys";
import { ga4Id } from "./config";

export const ga4Configured = () => Boolean(ga4Id() && process.env.GA4_API_SECRET);

const eur = (m: number) => Math.round(m) / 100;

type Row = {
  id: string;
  number: string;
  total_minor: number;
  shipping_minor: number;
  discount_code: string | null;
  created_at: string | Date;
  client_id: string;
};

// Сървърно purchase към GA4 (Measurement Protocol) ЕДНОКРАТНО (ledger: orders.ga4_sent_at).
// Работи само като РЕЗЕРВА: за потвърдени поръчки, чието браузърно purchase не е стигнало (затворен таб след плащане,
// ad-blocker). Не се праща веднага — иначе сървърното събитие без сесия би „откраднало“ атрибуцията от кампанията.
// Изпраща се само ако клиентът е дал аналитично съгласие (тогава в поръчката има ga_client_id).
export async function sendGa4Backup(r: Row): Promise<boolean> {
  await ensureKeys();
  if (!ga4Configured()) return false;
  const db = sql();
  const claimed = await db`update orders set ga4_sent_at = now() where id = ${r.id} and ga4_sent_at is null returning id`;
  if (!claimed.length) return false;
  const items = await db`select sku, title, quantity, unit_price_minor from order_items where order_id = ${r.id}`;
  const body = {
    client_id: r.client_id,
    timestamp_micros: new Date(r.created_at).getTime() * 1000,
    events: [
      {
        name: "purchase",
        params: {
          transaction_id: r.number,
          currency: "EUR",
          value: eur(r.total_minor),
          shipping: eur(r.shipping_minor),
          coupon: r.discount_code ?? undefined,
          items: items.map((i) => ({ item_id: i.sku as string, item_name: "LoveZone", item_variant: i.title as string, item_brand: "LoveZone", price: eur(i.unit_price_minor as number), quantity: i.quantity as number })),
        },
      },
    ],
  };
  const url = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(ga4Id())}&api_secret=${encodeURIComponent(process.env.GA4_API_SECRET!)}`;
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return true;
  } catch (e) {
    await db`update orders set ga4_sent_at = null where id = ${r.id}`;
    await db`insert into integration_errors (integration, operation, order_id, message) values ('ga4', 'purchase_backup', ${r.id}, ${(e as Error).message})`;
    return false;
  }
}

// Вика се от ежедневния cron: поръчки, потвърдени преди >30 мин, без браузърно purchase, не по-стари от 60 часа
// (Google приема събития до 72 ч. назад).
export async function runGa4Backup(): Promise<{ checked: number; sent: number }> {
  await ensureKeys();
  if (!ga4Configured() || !hasDb()) return { checked: 0, sent: 0 };
  const rows = await sql()`
    select id, number, total_minor, shipping_minor, discount_code, created_at, source->>'ga_client_id' as client_id
    from orders
    where purchase_tracked_at is null and ga4_sent_at is null
      and order_status <> 'cancelled' and (payment_method = 'cod' or payment_status = 'paid')
      and source->>'ga_client_id' is not null
      and created_at < now() - interval '30 minutes' and created_at > now() - interval '60 hours'
    order by created_at limit 100`;
  let sent = 0;
  for (const r of rows) if (await sendGa4Backup(r as unknown as Row)) sent++;
  return { checked: rows.length, sent };
}
