import "server-only";
import Stripe from "stripe";
import type { PaymentProvider } from "./types";

let client: Stripe | null = null;
const stripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY не е настроен");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
};

export const stripeProvider: PaymentProvider = {
  name: "stripe",
  configured: () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),

  async createCheckout(r) {
    const s = stripe();
    const line_items: Stripe.Checkout.SessionCreateParams.LineItem[] = r.items.map((i) => ({
      quantity: i.quantity,
      price_data: { currency: "eur", unit_amount: i.unitMinor, product_data: { name: i.name } },
    }));
    if (r.shippingMinor > 0)
      line_items.push({ quantity: 1, price_data: { currency: "eur", unit_amount: r.shippingMinor, product_data: { name: "Доставка" } } });
    const discounts = r.discountMinor
      ? [{ coupon: (await s.coupons.create({ amount_off: r.discountMinor, currency: "eur", duration: "once", name: "Отстъпка", max_redemptions: 1 })).id }]
      : undefined;
    const session = await s.checkout.sessions.create(
      {
        mode: "payment",
        locale: "bg",
        customer_email: r.email ?? undefined,
        client_reference_id: r.orderId,
        metadata: { order_id: r.orderId, order_number: r.orderNumber },
        payment_intent_data: { metadata: { order_id: r.orderId, order_number: r.orderNumber } },
        line_items,
        discounts,
        expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 2,
        success_url: r.successUrl,
        cancel_url: r.cancelUrl,
      },
      { idempotencyKey: `checkout-${r.orderId}-${r.totalMinor}` },
    );
    if (session.amount_total !== r.totalMinor) throw new Error(`Сумата в Stripe (${session.amount_total}) не съвпада с поръчката (${r.totalMinor})`);
    return { reference: session.id, url: session.url! };
  },

  async parseWebhook(rawBody, headers) {
    const event = stripe().webhooks.constructEvent(rawBody, headers.get("stripe-signature") ?? "", process.env.STRIPE_WEBHOOK_SECRET!);
    const paidTypes = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];
    const failTypes = ["checkout.session.async_payment_failed", "checkout.session.expired"];
    if (paidTypes.includes(event.type) || failTypes.includes(event.type)) {
      const s = event.data.object as Stripe.Checkout.Session;
      const paid = paidTypes.includes(event.type) && s.payment_status === "paid";
      if (paidTypes.includes(event.type) && !paid) return { kind: "ignored", eventId: event.id, type: event.type };
      return {
        kind: "payment",
        eventId: event.id,
        type: event.type,
        reference: s.id,
        status: paid ? "paid" : "failed",
        amountMinor: s.amount_total ?? 0,
        currency: (s.currency ?? "").toUpperCase(),
        orderId: s.metadata?.order_id ?? s.client_reference_id ?? null,
      };
    }
    return { kind: "ignored", eventId: event.id, type: event.type };
  },

  async retrieve(reference) {
    const s = await stripe().checkout.sessions.retrieve(reference);
    const status = s.payment_status === "paid" ? "paid" : s.status === "expired" ? "expired" : "pending";
    return { status, amountMinor: s.amount_total ?? 0, currency: (s.currency ?? "").toUpperCase(), url: s.url };
  },

  async refund(reference, amountMinor) {
    const s = await stripe().checkout.sessions.retrieve(reference);
    const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id;
    if (!pi) throw new Error("Няма плащане за възстановяване");
    const r = await stripe().refunds.create({ payment_intent: pi, amount: amountMinor });
    return { reference: r.id, status: r.status === "succeeded" ? "succeeded" : r.status === "failed" ? "failed" : "pending" };
  },
};
