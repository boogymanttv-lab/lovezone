import { sql } from "@/lib/db/client";
import { loadOrder } from "@/lib/orders/repo";
import { publicStepIndex, publicSteps, orderStatusLabel } from "@/lib/orders/status";
import { carrierName } from "@/lib/shipping";
import { guard, json, serverError } from "@/lib/security/api";
import { sha256 } from "@/lib/security/tokens";
import { trackSchema } from "@/lib/validation";
import { normalizePhone } from "@/lib/validation/phone";

export const runtime = "nodejs";

// Проследяване: номер ИЛИ токен + втори фактор (телефон/имейл). Връща само минимален статус.
export async function POST(req: Request) {
  const blocked = await guard(req, "tracking", 10, 300);
  if (blocked) return blocked;
  const parsed = trackSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.issues[0].message }, 400);
  const { order, token, contact } = parsed.data;
  const notFound = json({ error: "Не намерихме поръчка с тези данни. Проверете номера и телефона/имейла." }, 404);
  try {
    const o = token
      ? await loadOrder(sql(), { tokenHash: sha256(token) })
      : order
        ? await loadOrder(sql(), { number: order.trim().toUpperCase() })
        : null;
    if (!o) return notFound;
    const c = contact.trim().toLowerCase();
    const ok = c.includes("@") ? o.customer.email === c : normalizePhone(c) === o.customer.phone;
    if (!ok) return notFound;
    return json({
      number: o.number,
      status: o.orderStatus,
      statusLabel: publicStepIndex(o.orderStatus) >= 0 ? publicSteps[publicStepIndex(o.orderStatus)].label : orderStatusLabel[o.orderStatus],
      step: publicStepIndex(o.orderStatus),
      awaitingPayment: o.paymentMethod === "card" && o.paymentStatus === "pending",
      carrier: carrierName(o.shipping.carrier),
      waybill: o.shipment?.waybill ?? null,
      trackingUrl: o.shipment?.trackingUrl ?? null,
      createdAt: o.createdAt,
    });
  } catch (e) {
    return serverError(e, "tracking");
  }
}
