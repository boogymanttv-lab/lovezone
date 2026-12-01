import "server-only";
import type { Db } from "@/lib/db/client";
import type { CarrierCode, DeliveryType, PaymentMethod } from "@/lib/types";
import type { OrderStatus, PaymentStatus } from "./status";

export type OrderView = {
  id: string;
  number: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  customer: { firstName: string; lastName: string; phone: string; email: string | null };
  shipping: {
    carrier: CarrierCode;
    deliveryType: DeliveryType;
    officeCode: string | null;
    officeName: string | null;
    city: string;
    postcode: string | null;
    address: string | null;
    addressNote: string | null;
  };
  items: { offerCode: string; sku: string; title: string; units: number; quantity: number; unitMinor: number; lineMinor: number }[];
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  codFeeMinor: number;
  totalMinor: number;
  discountCode: string | null;
  discreet: boolean;
  notes: string | null;
  marketingConsent: boolean;
  nextOrderCode: string | null;
  source: Record<string, string> | null;
  clientMeta: { ip?: string; userAgent?: string; fbp?: string; fbc?: string } | null;
  purchaseTrackedAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  payment: { id: string; provider: string; reference: string | null; status: PaymentStatus; amountMinor: number; refundedMinor: number; checkoutUrl: string | null; paidAt: string | null } | null;
  shipment: {
    id: string;
    status: string;
    waybill: string | null;
    trackingUrl: string | null;
    labelUrl: string | null;
    costMinor: number | null;
    codMinor: number;
    manual: boolean;
    lastError: string | null;
  } | null;
};

export async function loadOrder(db: Db, where: { id?: string; tokenHash?: string; number?: string }): Promise<OrderView | null> {
  const rows = where.id
    ? await db`select * from orders where id = ${where.id}`
    : where.tokenHash
      ? await db`select * from orders where public_token_hash = ${where.tokenHash}`
      : await db`select * from orders where number = ${where.number ?? ""}`;
  const o = rows[0];
  if (!o) return null;
  const [items, pay, ship] = await Promise.all([
    db`select * from order_items where order_id = ${o.id as string} order by unit_price_minor desc`,
    db`select * from payments where order_id = ${o.id as string} order by created_at desc limit 1`,
    db`select * from shipments where order_id = ${o.id as string} order by created_at desc limit 1`,
  ]);
  const c = o.customer as OrderView["customer"];
  const s = o.shipping as OrderView["shipping"];
  const p = pay[0];
  const sh = ship[0];
  return {
    id: o.id as string,
    number: o.number as string,
    orderStatus: o.order_status as OrderStatus,
    paymentStatus: o.payment_status as PaymentStatus,
    paymentMethod: o.payment_method as PaymentMethod,
    customer: c,
    shipping: s,
    items: items.map((i) => ({
      offerCode: i.offer_code as string,
      sku: i.sku as string,
      title: i.title as string,
      units: i.units as number,
      quantity: i.quantity as number,
      unitMinor: i.unit_price_minor as number,
      lineMinor: i.line_total_minor as number,
    })),
    subtotalMinor: o.subtotal_minor as number,
    discountMinor: o.discount_minor as number,
    shippingMinor: o.shipping_minor as number,
    codFeeMinor: o.cod_fee_minor as number,
    totalMinor: o.total_minor as number,
    discountCode: (o.discount_code as string | null) ?? null,
    discreet: Boolean(o.discreet),
    notes: (o.notes as string | null) ?? null,
    marketingConsent: Boolean(o.marketing_consent),
    nextOrderCode: (o.next_order_code as string | null) ?? null,
    source: (o.source as Record<string, string> | null) ?? null,
    clientMeta: (o.client_meta as OrderView["clientMeta"]) ?? null,
    purchaseTrackedAt: o.purchase_tracked_at ? String(o.purchase_tracked_at) : null,
    cancelReason: (o.cancel_reason as string | null) ?? null,
    createdAt: new Date(o.created_at as string).toISOString(),
    payment: p
      ? {
          id: p.id as string,
          provider: p.provider as string,
          reference: (p.provider_reference as string | null) ?? null,
          status: p.status as PaymentStatus,
          amountMinor: p.amount_minor as number,
          refundedMinor: p.refunded_minor as number,
          checkoutUrl: (p.checkout_url as string | null) ?? null,
          paidAt: p.paid_at ? new Date(p.paid_at as string).toISOString() : null,
        }
      : null,
    shipment: sh
      ? {
          id: sh.id as string,
          status: sh.status as string,
          waybill: (sh.waybill as string | null) ?? null,
          trackingUrl: (sh.tracking_url as string | null) ?? null,
          labelUrl: (sh.label_url as string | null) ?? null,
          costMinor: (sh.cost_minor as number | null) ?? null,
          codMinor: sh.cod_minor as number,
          manual: Boolean(sh.manual),
          lastError: (sh.last_error as string | null) ?? null,
        }
      : null,
  };
}

export async function addEvent(db: Db, orderId: string, type: string, message: string, data?: unknown, actorId?: string | null) {
  await db`insert into order_events (order_id, type, message, data, actor_id) values (${orderId}, ${type}, ${message}, ${data ? db.json(data as never) : null}, ${actorId ?? null})`;
}

export const deliveryLine = (s: OrderView["shipping"]) =>
  s.deliveryType === "office"
    ? `${s.officeName ?? "офис"}${s.city ? ", " + s.city : ""}`
    : `${s.city}${s.postcode ? " " + s.postcode : ""}, ${s.address ?? ""}`;
