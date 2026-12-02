import "server-only";
import { createHash } from "crypto";
import { hasDb, sql } from "@/lib/db/client";
import { ensureKeys } from "@/lib/integrations/keys";
import { pixelId } from "./config";

const sha = (v?: string | null) => (v ? createHash("sha256").update(v.trim().toLowerCase()).digest("hex") : undefined);

export const capiConfigured = () => Boolean(pixelId() && process.env.META_CAPI_ACCESS_TOKEN);

type Input = {
  orderId: string;
  orderNumber: string;
  valueMinor: number;
  contentIds: string[];
  email: string | null;
  phone: string;
  firstName: string;
  lastName: string;
  city: string;
  sourceUrl: string;
  meta: { ip?: string; userAgent?: string; fbp?: string; fbc?: string } | null; // null = няма рекламно съгласие
};

// Сървърно Purchase към Meta. Изпраща се ЕДНОКРАТНО (ledger: orders.capi_sent_at) и само при рекламно съгласие.
// event_id = номер на поръчката → дедупликация с браузърния Pixel.
export async function sendPurchase(i: Input) {
  await ensureKeys();
  if (!capiConfigured() || !i.meta) return;
  if (hasDb()) {
    const claimed = await sql()`update orders set capi_sent_at = now() where id = ${i.orderId} and capi_sent_at is null returning id`;
    if (!claimed.length) return;
  }
  const body = {
    data: [
      {
        event_name: "Purchase",
        event_time: Math.floor(Date.now() / 1000),
        event_id: i.orderNumber,
        action_source: "website",
        event_source_url: i.sourceUrl,
        user_data: {
          em: i.email ? [sha(i.email)] : undefined,
          ph: [sha(i.phone)],
          fn: [sha(i.firstName)],
          ln: [sha(i.lastName)],
          ct: [sha(i.city.replace(/\s/g, ""))],
          country: [sha("bg")],
          client_ip_address: i.meta.ip,
          client_user_agent: i.meta.userAgent,
          fbp: i.meta.fbp,
          fbc: i.meta.fbc,
        },
        custom_data: { currency: "EUR", value: i.valueMinor / 100, content_ids: i.contentIds, content_type: "product", order_id: i.orderNumber },
      },
    ],
    test_event_code: process.env.META_CAPI_TEST_EVENT_CODE || undefined,
  };
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${pixelId()}/events?access_token=${process.env.META_CAPI_ACCESS_TOKEN}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  } catch (e) {
    if (hasDb()) {
      await sql()`update orders set capi_sent_at = null where id = ${i.orderId}`;
      await sql()`insert into integration_errors (integration, operation, order_id, message) values ('meta', 'purchase', ${i.orderId}, ${(e as Error).message})`;
    }
  }
}
