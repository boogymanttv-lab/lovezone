import { sql } from "@/lib/db/client";
import { guard, json, serverError } from "@/lib/security/api";
import { loadOrder } from "@/lib/orders/repo";
import { sha256 } from "@/lib/security/tokens";

export const runtime = "nodejs";

// Ledger за браузърното purchase събитие: връща данните ЕДНОКРАТНО за потвърдена поръчка.
// Презареждане или отваряне от друго устройство не води до дублиране.
export async function POST(req: Request) {
  const blocked = await guard(req, "purchase-event", 20, 60);
  if (blocked) return blocked;
  const { token } = (await req.json().catch(() => ({}))) as { token?: string };
  if (!token || token.length > 80) return json({ fire: false });
  try {
    const db = sql();
    const [o] = await db`update orders set purchase_tracked_at = now()
      where public_token_hash = ${sha256(token)} and purchase_tracked_at is null
        and order_status <> 'cancelled' and (payment_method = 'cod' or payment_status = 'paid')
      returning id, number, total_minor, shipping_minor, discount_code`;
    if (!o) return json({ fire: false });
    const items = await db`select sku, title, quantity, unit_price_minor from order_items where order_id = ${o.id as string}`;
    // Данните на клиента се връщат САМО на притежателя на токена (неговата страница за потвърждение) и се ползват
    // в браузъра единствено при рекламно съгласие — за Enhanced Conversions (gtag.js ги хешира).
    const full = await loadOrder(db, { id: o.id as string });
    return json({
      fire: true,
      transactionId: o.number,
      valueMinor: o.total_minor,
      shippingMinor: o.shipping_minor,
      coupon: o.discount_code,
      customer: full
        ? { email: full.customer.email, phone: full.customer.phone, firstName: full.customer.firstName, lastName: full.customer.lastName, city: full.shipping.city }
        : undefined,
      items: items.map((i) => ({ sku: i.sku, title: i.title, quantity: i.quantity, priceMinor: i.unit_price_minor })),
    });
  } catch (e) {
    return serverError(e, "purchase-event");
  }
}
