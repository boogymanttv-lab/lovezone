import { ensureKeys } from "@/lib/integrations/keys";
import { scheduleReviewRequest } from "@/lib/marketing/automation";
import "server-only";
import { sql, type Tx } from "@/lib/db/client";
import { loadSettings } from "@/lib/content/store";
import { providerByName } from "@/lib/payments";
import { couriers } from "@/lib/shipping";
import { releaseOrderResources } from "./inventory";
import { emailCustomer } from "./notify";
import { addEvent, loadOrder } from "./repo";
import { canTransition, orderStatusLabel, type OrderStatus } from "./status";

export type Actor = { id: string; email: string };

export class OpError extends Error {}

async function audit(tx: Tx, actor: Actor, action: string, entityId: string, before: unknown, after: unknown) {
  await tx`insert into audit_logs (actor_id, actor_email, action, entity, entity_id, before, after)
    values (${actor.id}, ${actor.email}, ${action}, 'order', ${entityId}, ${tx.json(before as never)}, ${tx.json(after as never)})`;
}

export async function changeStatus(orderId: string, to: OrderStatus, actor: Actor, reason?: string) {
  const db = sql();
  let from: OrderStatus = "new";
  await db.begin(async (tx: Tx) => {
    const [o] = await tx`select order_status, payment_method, payment_status from orders where id = ${orderId} for update`;
    if (!o) throw new OpError("Поръчката не е намерена");
    from = o.order_status as OrderStatus;
    if (!canTransition(from, to)) throw new OpError(`Не може от „${orderStatusLabel[from]}“ към „${orderStatusLabel[to]}“`);
    if (to === "cancelled") {
      if (o.payment_status === "paid") throw new OpError("Поръчката е платена — първо направете възстановяване на сумата");
      await tx`update orders set order_status = 'cancelled', cancel_reason = ${reason ?? null} where id = ${orderId}`;
      await releaseOrderResources(tx, orderId, reason ?? "Отказана от администратор", actor.id);
      await tx`update shipments set status = 'cancelled' where order_id = ${orderId} and status = 'pending'`;
    } else {
      await tx`update orders set order_status = ${to} where id = ${orderId}`;
    }
    if (to === "delivered") {
      await tx`update shipments set status = 'delivered' where order_id = ${orderId}`;
      if (o.payment_method === "cod") {
        // Доставено с наложен платеж = куриерът е събрал сумата; превеждането се отбелязва отделно
        await tx`update payments set status = 'cash_on_delivery' where order_id = ${orderId} and status = 'cash_on_delivery'`;
      }
    }
    if (to === "returned") await releaseOrderResources(tx, orderId, "Върната пратка", actor.id);
    await addEvent(tx, orderId, "status", `${orderStatusLabel[from]} → ${orderStatusLabel[to]}${reason ? ` (${reason})` : ""}`, null, actor.id);
    await audit(tx, actor, "order.status", orderId, { status: from }, { status: to, reason });
  });
  const order = (await loadOrder(db, { id: orderId }))!;
  if (to === "shipped") await emailCustomer(order, "shipped");
  if (to === "delivered") {
    await emailCustomer(order, "delivered");
    await scheduleReviewRequest(orderId);
  }
  if (to === "cancelled") await emailCustomer(order, "cancelled");
}

export async function addNote(orderId: string, note: string, actor: Actor) {
  await addEvent(sql(), orderId, "note", note.slice(0, 1000), null, actor.id);
}

export async function markCodCollected(orderId: string, actor: Actor, note?: string) {
  await sql().begin(async (tx: Tx) => {
    const [p] = await tx`select id, status from payments where order_id = ${orderId} and provider = 'cod' for update`;
    if (!p || p.status !== "cash_on_delivery") throw new OpError("Няма неотчетен наложен платеж");
    await tx`update payments set status = 'collected', paid_at = now() where id = ${p.id as string}`;
    await tx`update orders set payment_status = 'collected' where id = ${orderId}`;
    await addEvent(tx, orderId, "payment", `Наложеният платеж е отчетен като получен${note ? ` (${note})` : ""}`, null, actor.id);
    await audit(tx, actor, "payment.cod_collected", orderId, { status: "cash_on_delivery" }, { status: "collected", note });
  });
}

export async function refund(orderId: string, amountMinor: number, method: "api" | "manual", reason: string, actor: Actor) {
  const db = sql();
  const order = await loadOrder(db, { id: orderId });
  const p = order?.payment;
  if (!order || !p) throw new OpError("Няма плащане");
  if (!["paid", "collected", "partially_refunded"].includes(p.status)) throw new OpError("Може да се възстанови само получено плащане");
  const remaining = p.amountMinor - p.refundedMinor;
  if (amountMinor <= 0 || amountMinor > remaining) throw new OpError(`Сумата трябва да е между 0,01 и ${(remaining / 100).toFixed(2)} €`);

  let providerRef: string | null = null;
  let status: "succeeded" | "pending" | "failed" = "succeeded";
  if (method === "api") {
    const provider = providerByName(p.provider);
    if (!provider?.configured() || !p.reference) throw new OpError("Възстановяване през API не е налично — използвайте ръчна процедура");
    try {
      const r = await provider.refund(p.reference, amountMinor);
      providerRef = r.reference;
      status = r.status;
    } catch (e) {
      await db`insert into integration_errors (integration, operation, order_id, message) values (${p.provider}, 'refund', ${orderId}, ${(e as Error).message})`;
      throw new OpError(`Операторът отказа: ${(e as Error).message}`);
    }
    if (status === "failed") throw new OpError("Операторът върна неуспешно възстановяване");
  }
  await db.begin(async (tx: Tx) => {
    await tx`insert into refunds (payment_id, amount_minor, provider_reference, method, status, reason, actor_id)
      values (${p.id}, ${amountMinor}, ${providerRef}, ${method}, ${status}, ${reason}, ${actor.id})`;
    const newRefunded = p.refundedMinor + amountMinor;
    const ps = newRefunded >= p.amountMinor ? "refunded" : "partially_refunded";
    await tx`update payments set refunded_minor = ${newRefunded}, status = ${ps} where id = ${p.id}`;
    await tx`update orders set payment_status = ${ps}, order_status = case when ${ps} = 'refunded' and order_status in ('returned','cancelled','delivered') then 'refunded' else order_status end where id = ${orderId}`;
    await addEvent(tx, orderId, "payment", `Възстановяване ${(amountMinor / 100).toFixed(2)} € (${method === "api" ? "през оператора" : "ръчно"}${status === "pending" ? ", чака потвърждение" : ""}): ${reason}`, null, actor.id);
    await audit(tx, actor, "payment.refund", orderId, { refunded: p.refundedMinor }, { refunded: newRefunded, method, reason });
  });
  await emailCustomer((await loadOrder(db, { id: orderId }))!, "refund");
  return status;
}

export async function createWaybill(orderId: string, actor: Actor | null) {
  const db = sql();
  const order = await loadOrder(db, { id: orderId });
  if (!order?.shipment) throw new OpError("Няма данни за доставка");
  if (order.shipment.waybill) throw new OpError("Вече има товарителница");
  if (order.paymentMethod === "card" && order.paymentStatus !== "paid") throw new OpError("Поръчката с карта още не е платена");
  await ensureKeys();
  const adapter = couriers[order.shipping.carrier];
  if (!adapter.configured()) throw new OpError(`${adapter.name}: няма API достъп — въведете товарителницата ръчно`);
  const settings = await loadSettings();
  if (!settings.shipping.sender.name || !settings.shipping.sender.phone) throw new OpError("Попълнете данните на подателя в Настройки → Доставка");
  if (order.shipping.deliveryType === "office" && !order.shipping.officeCode) throw new OpError("Офисът е въведен ръчно (без код) — изберете офис или въведете товарителницата ръчно");
  try {
    const r = await adapter.createWaybill({
      orderNumber: order.number,
      receiver: { name: `${order.customer.firstName} ${order.customer.lastName}`, phone: order.customer.phone.replace(/^359/, "0") },
      deliveryType: order.shipping.deliveryType,
      officeCode: order.shipping.officeCode,
      city: order.shipping.city,
      postcode: order.shipping.postcode,
      address: [order.shipping.address, order.shipping.addressNote].filter(Boolean).join(", ") || null,
      codMinor: order.paymentMethod === "cod" ? order.totalMinor : 0,
      declaredDescription: "Настолна игра",
      sender: settings.shipping.sender,
      weightKg: settings.shipping.parcelWeightKg,
    });
    await db.begin(async (tx: Tx) => {
      await tx`update shipments set waybill = ${r.waybill}, tracking_url = ${r.trackingUrl}, label_url = ${r.labelUrl}, cost_minor = ${r.costMinor},
        status = 'created', last_error = null where id = ${order.shipment!.id}`;
      await addEvent(tx, orderId, "shipment", `Създадена товарителница ${adapter.name} ${r.waybill}`, r, actor?.id);
      if (actor) await audit(tx, actor, "shipment.create", orderId, null, r);
    });
    return r;
  } catch (e) {
    if (e instanceof OpError) throw e;
    const msg = (e as Error).message;
    await db`update shipments set status = 'error', last_error = ${msg} where id = ${order.shipment.id}`;
    await db`insert into integration_errors (integration, operation, order_id, message) values (${adapter.code}, 'createWaybill', ${orderId}, ${msg})`;
    throw new OpError(`${adapter.name}: ${msg}`);
  }
}

export async function setManualWaybill(orderId: string, waybill: string, actor: Actor) {
  const db = sql();
  const order = await loadOrder(db, { id: orderId });
  if (!order?.shipment) throw new OpError("Няма данни за доставка");
  const adapter = couriers[order.shipping.carrier];
  const clean = waybill.trim();
  if (!/^[A-Za-z0-9-]{5,40}$/.test(clean)) throw new OpError("Невалиден номер на товарителница");
  await db.begin(async (tx: Tx) => {
    await tx`update shipments set waybill = ${clean}, tracking_url = ${adapter.trackingUrl(clean)}, status = 'created', manual = true, last_error = null where id = ${order.shipment!.id}`;
    await addEvent(tx, orderId, "shipment", `Ръчно въведена товарителница ${clean}`, null, actor.id);
    await audit(tx, actor, "shipment.manual", orderId, { waybill: order.shipment!.waybill }, { waybill: clean });
  });
}
