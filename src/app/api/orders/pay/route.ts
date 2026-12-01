import { sql } from "@/lib/db/client";
import { OrderError, startCardPayment } from "@/lib/orders/create";
import { loadOrder } from "@/lib/orders/repo";
import { guard, json, serverError } from "@/lib/security/api";
import { sha256 } from "@/lib/security/tokens";

export const runtime = "nodejs";

// Повторен опит за плащане с карта по съществуваща неплатена поръчка
export async function POST(req: Request) {
  const blocked = await guard(req, "pay", 6, 300);
  if (blocked) return blocked;
  const { token } = (await req.json().catch(() => ({}))) as { token?: string };
  if (!token || token.length > 80) return json({ error: "Невалидна заявка" }, 400);
  try {
    const o = await loadOrder(sql(), { tokenHash: sha256(token) });
    if (!o || o.paymentMethod !== "card") return json({ error: "Поръчката не е намерена" }, 404);
    if (o.paymentStatus !== "pending" || o.orderStatus === "cancelled") return json({ error: "Поръчката не очаква плащане" }, 409);
    return json({ redirect: await startCardPayment(o.id) });
  } catch (e) {
    if (e instanceof OrderError) return json({ error: e.message }, e.status);
    return serverError(e, "pay");
  }
}
