import { orderSchema, fieldErrors } from "@/lib/validation";
import { createOrder, OrderError } from "@/lib/orders/create";
import { guard, json, serverError } from "@/lib/security/api";
import { clientIp } from "@/lib/security/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const blocked = await guard(req, "order", 8, 600);
  if (blocked) return blocked;
  const parsed = orderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Моля, проверете отбелязаните полета.", fieldErrors: fieldErrors(parsed.error) }, 400);
  if (parsed.data.website) return json({ error: "Заявката е отхвърлена" }, 400);
  try {
    const r = await createOrder(parsed.data, { ip: clientIp(req), userAgent: req.headers.get("user-agent") });
    return json({ number: r.number, token: r.token, redirect: r.redirect, replay: r.replay });
  } catch (e) {
    if (e instanceof OrderError) return json({ error: e.message, fieldErrors: e.fieldErrors }, e.status);
    return serverError(e, "orders");
  }
}
