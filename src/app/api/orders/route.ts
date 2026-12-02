import { orderSchema, fieldErrors } from "@/lib/validation";
import { createOrder, OrderError } from "@/lib/orders/create";
import { addAddress, currentAccount } from "@/lib/account";
import { guard, json, serverError } from "@/lib/security/api";
import { clientIp } from "@/lib/security/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const blocked = await guard(req, "order", 8, 600);
  if (blocked) return blocked;
  const raw = await req.json().catch(() => null);
  const parsed = orderSchema.safeParse(raw);
  if (!parsed.success) return json({ error: "Моля, проверете отбелязаните полета.", fieldErrors: fieldErrors(parsed.error) }, 400);
  if (parsed.data.website) return json({ error: "Заявката е отхвърлена" }, 400);
  try {
    const r = await createOrder(parsed.data, { ip: clientIp(req), userAgent: req.headers.get("user-agent") });
    if (!r.replay && (raw as { saveAddress?: boolean } | null)?.saveAddress === true) {
      try {
        const acc = await currentAccount();
        const d = parsed.data;
        if (acc) await addAddress(acc.id, { carrier: d.carrier, deliveryType: d.deliveryType, officeCode: d.officeCode ?? "", officeName: d.officeName ?? "", city: d.city ?? "", postcode: d.postcode ?? "", address: d.address ?? "", addressNote: d.addressNote ?? "" });
      } catch (e) {
        console.error("[account-address]", (e as Error).message);
      }
    }
    return json({ number: r.number, token: r.token, redirect: r.redirect, replay: r.replay });
  } catch (e) {
    if (e instanceof OrderError) return json({ error: e.message, fieldErrors: e.fieldErrors }, e.status);
    return serverError(e, "orders");
  }
}
