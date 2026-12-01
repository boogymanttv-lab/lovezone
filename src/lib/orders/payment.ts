import "server-only";
import { sql, type Tx } from "@/lib/db/client";
import { providerByName } from "@/lib/payments";
import type { WebhookResult } from "@/lib/payments/types";
import { releaseOrderResources } from "./inventory";
import { alertAdmin, emailAdminNewOrder, emailCustomer, serverPurchase } from "./notify";
import { addEvent, loadOrder } from "./repo";
import { createWaybill } from "./ops";
import { loadSettings } from "@/lib/content/store";

type PaymentEvent = Extract<WebhookResult, { kind: "payment" }>;

// Записва входящото събитие; връща false, ако вече е обработено (идемпотентност на webhook-ите)
export async function claimWebhook(provider: string, eventId: string, type: string) {
  const db = sql();
  const r = await db`insert into webhook_events (provider, event_id, type) values (${provider}, ${eventId}, ${type})
    on conflict (provider, event_id) do update set attempts = webhook_events.attempts + 1
    returning status, (xmax = 0) as inserted`;
  return r[0].inserted || r[0].status === "failed";
}

export async function finishWebhook(provider: string, eventId: string, status: "processed" | "ignored" | "failed", error?: string) {
  await sql()`update webhook_events set status = ${status}, error = ${error ?? null}, processed_at = now() where provider = ${provider} and event_id = ${eventId}`;
}

// Прилага резултат от плащане. Платено = само след проверен webhook или server-side retrieve.
export async function applyPayment(provider: string, e: PaymentEvent): Promise<"paid" | "failed" | "noop"> {
  const db = sql();
  let outcome = "noop" as "paid" | "failed" | "noop";
  let orderId = "";
  await db.begin(async (tx: Tx) => {
    const [p] = await tx`select p.*, o.order_status from payments p join orders o on o.id = p.order_id
      where p.provider = ${provider} and p.provider_reference = ${e.reference} for update of p`;
    if (!p) throw new Error(`Няма плащане с reference ${e.reference}`);
    orderId = p.order_id as string;
    if (e.orderId && e.orderId !== orderId) throw new Error("Несъответствие между поръчка и плащане");

    if (e.status === "paid") {
      if (p.status === "paid") return;
      if (e.amountMinor !== p.amount_minor || e.currency !== "EUR") {
        await addEvent(tx, orderId, "payment", `ВНИМАНИЕ: сумата/валутата не съвпада (${e.amountMinor} ${e.currency})`);
        throw new Error(`Сумата не съвпада за ${e.reference}: ${e.amountMinor} ${e.currency} ≠ ${p.amount_minor} EUR`);
      }
      await tx`update payments set status = 'paid', paid_at = now() where id = ${p.id as string}`;
      await tx`update orders set payment_status = 'paid' where id = ${orderId}`;
      // Ако неплатената поръчка вече е била отказана (изтекла сесия), а плащането все пак е дошло — сигнализираме
      if (p.order_status === "cancelled") await addEvent(tx, orderId, "payment", "Плащане по вече отказана поръчка — нужна е ръчна проверка/възстановяване");
      await addEvent(tx, orderId, "payment", "Плащането е потвърдено от платежния оператор", { reference: e.reference });
      outcome = "paid";
    } else {
      if (p.status !== "pending") return;
      await tx`update payments set status = 'failed' where id = ${p.id as string}`;
      await tx`update orders set payment_status = 'failed', order_status = case when order_status = 'new' then 'cancelled' else order_status end,
        cancel_reason = coalesce(cancel_reason, 'Неуспешно/изтекло картово плащане') where id = ${orderId}`;
      await releaseOrderResources(tx, orderId, "Неуспешно плащане");
      await addEvent(tx, orderId, "payment", "Плащането е неуспешно или сесията е изтекла; поръчката е отказана и наличността е върната");
      outcome = "failed";
    }
  });

  if (outcome === "paid") {
    const order = (await loadOrder(db, { id: orderId }))!;
    await Promise.allSettled([emailCustomer(order, "order_received"), emailAdminNewOrder(order), serverPurchase(order)]);
    if (order.orderStatus !== "cancelled" && (await loadSettings()).shipping.autoCreateWaybill) await createWaybill(orderId, null).catch(() => {});
    if (order.orderStatus === "cancelled") await alertAdmin("Плащане по отказана поръчка", `Поръчка ${order.number} е платена след отказ. Проверете и възстановете сумата при нужда.`);
  }
  return outcome;
}

// Резервна server-side проверка при връщане на клиента от платежната страница.
// Не маркира плащане само заради redirect — пита оператора.
export async function verifyOnReturn(orderId: string) {
  const db = sql();
  const [p] = await db`select provider, provider_reference, status from payments where order_id = ${orderId} order by created_at desc limit 1`;
  if (!p || p.status !== "pending" || !p.provider_reference) return p?.status as string | undefined;
  const provider = providerByName(p.provider as string);
  if (!provider?.configured()) return "pending";
  const r = await provider.retrieve(p.provider_reference as string);
  if (r.status === "paid") {
    const eventId = `retrieve:${p.provider_reference}`;
    if (await claimWebhook(provider.name, eventId, "retrieve.paid")) {
      try {
        await applyPayment(provider.name, { kind: "payment", eventId, type: "retrieve", reference: p.provider_reference as string, status: "paid", amountMinor: r.amountMinor, currency: r.currency, orderId });
        await finishWebhook(provider.name, eventId, "processed");
      } catch (e) {
        await finishWebhook(provider.name, eventId, "failed", (e as Error).message);
      }
    }
    return "paid";
  }
  return "pending";
}
