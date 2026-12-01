import { NextResponse } from "next/server";
import { cardProvider } from "@/lib/payments";
import { applyPayment, claimWebhook, finishWebhook } from "@/lib/orders/payment";
import { alertAdmin } from "@/lib/orders/notify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Stripe → Developers → Webhooks → https://lovezonebg.com/api/payments/webhook
// Събития: checkout.session.completed, checkout.session.async_payment_succeeded,
//          checkout.session.async_payment_failed, checkout.session.expired
export async function POST(req: Request) {
  const provider = cardProvider();
  if (!provider) return NextResponse.json({ error: "not configured" }, { status: 503 });
  const raw = await req.text();
  let ev;
  try {
    ev = await provider.parseWebhook(raw, req.headers);
  } catch {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }
  if (!(await claimWebhook(provider.name, ev.eventId, ev.type))) return NextResponse.json({ received: true, duplicate: true });
  if (ev.kind === "ignored") {
    await finishWebhook(provider.name, ev.eventId, "ignored");
    return NextResponse.json({ received: true });
  }
  try {
    await applyPayment(provider.name, ev);
    await finishWebhook(provider.name, ev.eventId, "processed");
    return NextResponse.json({ received: true });
  } catch (e) {
    const msg = (e as Error).message;
    await finishWebhook(provider.name, ev.eventId, "failed", msg);
    await alertAdmin("Грешка при обработка на плащане", `${ev.type} ${ev.reference}: ${msg}`).catch(() => {});
    return NextResponse.json({ error: "processing failed" }, { status: 500 }); // операторът ще опита отново
  }
}
