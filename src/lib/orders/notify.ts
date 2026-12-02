import { ensureKeys } from "@/lib/integrations/keys";
import "server-only";
import { sql } from "@/lib/db/client";
import { loadSettings } from "@/lib/content/store";
import { sendEmail } from "@/lib/email/send";
import { adminAlert, templates, type EmailCtx, type EmailOrder, type TemplateName } from "@/lib/email/templates";
import { sendPurchase } from "@/lib/analytics/capi";
import { carrierName } from "@/lib/shipping";
import { siteUrl } from "@/lib/seo/site-url";
import { orderToken } from "@/lib/security/secret";
import { addEvent, deliveryLine, type OrderView } from "./repo";

async function ctx(): Promise<{ ctx: EmailCtx; nextOrderPercent: number }> {
  const s = await loadSettings();
  const c = s.company;
  return {
    ctx: {
      siteUrl: siteUrl(),
      companyLine: [c.legalName, c.eik && `ЕИК ${c.eik}`, c.address].filter(Boolean).join(" · ") || "LoveZone",
      contactLine: [s.contact.email, s.contact.phone].filter(Boolean).join(" · "),
    },
    nextOrderPercent: s.store.nextOrderPercent,
  };
}

export const trackUrl = (o: Pick<OrderView, "id">) => `${siteUrl()}/prosledi-porachka?t=${orderToken(o.id)}`;

function toEmail(o: OrderView, nextOrderPercent: number): EmailOrder {
  return {
    number: o.number,
    firstName: o.customer.firstName,
    lastName: o.customer.lastName,
    phone: o.customer.phone,
    email: o.customer.email,
    items: o.items.map((i) => ({ title: i.title, quantity: i.quantity, lineMinor: i.lineMinor })),
    subtotalMinor: o.subtotalMinor,
    discountMinor: o.discountMinor,
    discountCode: o.discountCode,
    shippingMinor: o.shippingMinor,
    codFeeMinor: o.codFeeMinor,
    totalMinor: o.totalMinor,
    paymentMethod: o.paymentMethod,
    carrierName: carrierName(o.shipping.carrier),
    deliveryLine: deliveryLine(o.shipping),
    discreet: o.discreet,
    notes: o.notes,
    trackUrl: trackUrl(o),
    nextOrderCode: o.nextOrderCode,
    nextOrderPercent,
    waybill: o.shipment?.waybill,
    trackingUrl: o.shipment?.trackingUrl,
  };
}

export async function emailCustomer(o: OrderView, template: Exclude<TemplateName, "admin_new_order">) {
  if (!o.customer.email) return false;
  const { ctx: c, nextOrderPercent } = await ctx();
  const m = templates[template](toEmail(o, nextOrderPercent), c);
  const ok = await sendEmail({ to: o.customer.email, subject: m.subject, html: m.html, template, orderId: o.id });
  await addEvent(sql(), o.id, "email", ok ? `Изпратен имейл: ${m.subject}` : `Имейлът не е изпратен: ${m.subject}`);
  return ok;
}

export async function emailAdminNewOrder(o: OrderView) {
  await ensureKeys();
  const to = process.env.ADMIN_NOTIFICATION_EMAIL;
  if (!to) return;
  const { ctx: c, nextOrderPercent } = await ctx();
  const m = templates.admin_new_order(toEmail(o, nextOrderPercent), c);
  await sendEmail({ to, subject: m.subject, html: m.html, template: "admin_new_order", orderId: o.id });
}

export async function alertAdmin(subject: string, message: string) {
  await ensureKeys();
  const to = process.env.ADMIN_NOTIFICATION_EMAIL;
  if (!to) return;
  const { ctx: c } = await ctx();
  const m = adminAlert(c, subject, message);
  await sendEmail({ to, subject: m.subject, html: m.html, template: "admin_alert" });
}

// Purchase се изпраща към Meta само за потвърдени поръчки (COD — при запис; карта — след платено)
export async function serverPurchase(o: OrderView) {
  await sendPurchase({
    orderId: o.id,
    orderNumber: o.number,
    valueMinor: o.totalMinor,
    contentIds: o.items.map((i) => i.sku),
    email: o.customer.email,
    phone: o.customer.phone,
    firstName: o.customer.firstName,
    lastName: o.customer.lastName,
    city: o.shipping.city,
    sourceUrl: `${siteUrl()}/porachka`,
    meta: o.clientMeta,
  });
}
