import { ensureKeys } from "@/lib/integrations/keys";
import { markCartRecovered } from "@/lib/marketing/automation";
import "server-only";
import { sql, type Tx } from "@/lib/db/client";
import { loadSettings, mapOffer } from "@/lib/content/store";
import { cardProvider } from "@/lib/payments";
import { PricingError, quote } from "@/lib/pricing";
import { friendlyCode, sha256 } from "@/lib/security/tokens";
import { orderToken } from "@/lib/security/secret";
import { siteUrl } from "@/lib/seo/site-url";
import { getOffice } from "@/lib/shipping";
import type { OrderData } from "@/lib/validation";
import { findDiscount } from "./discounts";
import { emailAdminNewOrder, emailCustomer, serverPurchase } from "./notify";
import { addEvent, loadOrder } from "./repo";
import { createWaybill } from "./ops";

export class OrderError extends Error {
  constructor(message: string, public status = 400, public fieldErrors?: Record<string, string>) {
    super(message);
  }
}

export type CreateResult = { orderId: string; number: string; token: string; redirect: string | null; replay: boolean };

type Ctx = { ip: string; userAgent: string | null };

export async function createOrder(d: OrderData, ctx: Ctx): Promise<CreateResult> {
  await ensureKeys();
  const db = sql();

  // 1) Идемпотентност: повторена заявка със същия ключ връща същата поръчка
  const existing = await db`select id, number, payment_method, payment_status from orders where idempotency_key = ${d.idempotencyKey}`;
  if (existing[0]) return replay(existing[0].id as string, existing[0].number as string);

  const settings = await loadSettings();
  if (!settings.store.salesEnabled) throw new OrderError("Продажбите временно са спрени. Опитайте по-късно.", 503);
  const provider = d.payment === "card" ? cardProvider() : null;
  if (d.payment === "card" && !provider) throw new OrderError("Плащането с карта временно не е налично. Изберете наложен платеж.", 503, { payment: "Не е налично" });

  // Офисът трябва да съществува в кеша, ако кешът е наличен (иначе — ръчно въведен офис)
  let officeName = d.officeName;
  let officeCode: string | null = d.officeCode || null;
  if (d.deliveryType === "office" && officeCode) {
    const office = await getOffice(d.carrier, officeCode);
    if (!office) throw new OrderError("Избраният офис не е намерен. Изберете отново.", 400, { officeName: "Изберете офис от списъка" });
    officeName = `${office.name}${office.address ? " — " + office.address : ""}`;
  }

  const token = { value: "", hash: "" };
  let orderId = "";
  let number = "";

  try {
    await db.begin(async (tx: Tx) => {
      // Пакети от всички активни продукти — в една поръчка могат да са смесени
      const offers = (await tx`select po.* from product_offers po join products p on p.id = po.product_id where po.active and p.active`).map(mapOffer);
      if (!offers.length) throw new OrderError("Продуктът не е наличен", 503);

      // Отстъпка — заключваме реда, за да не се надвиши лимитът при паралелни поръчки
      let discount = null as Awaited<ReturnType<typeof findDiscount>> | null;
      if (d.discountCode) {
        discount = await findDiscount(tx, d.discountCode, d.phone, true);
        if ("error" in discount) throw new OrderError(discount.error, 400, { discountCode: discount.error });
      }
      const rule = discount && "rule" in discount ? discount.rule : null;

      // Сървърът е източникът на истина за всички суми
      const q = quote({ lines: d.lines, offers, shipping: settings.shipping, carrier: d.carrier, deliveryType: d.deliveryType, payment: d.payment, discount: rule });
      if (q.discountError) throw new OrderError(q.discountError, 400, { discountCode: q.discountError });

      // Наличност по продукт (заключваме редовете в еднакъв ред, за да няма взаимно блокиране)
      const unitsByProduct = new Map<string, number>();
      for (const i of q.items) unitsByProduct.set(i.offer.productId, (unitsByProduct.get(i.offer.productId) ?? 0) + i.offer.units * i.qty);
      const tracked = new Map<string, number>(); // productId → единици за изписване
      for (const productId of [...unitsByProduct.keys()].sort()) {
        const units = unitsByProduct.get(productId)!;
        const [inv] = await tx`select stock, track_stock from inventory where product_id = ${productId} for update`;
        if (!inv?.track_stock) continue;
        if ((inv.stock as number) < units) {
          const [pr] = await tx`select name from products where id = ${productId}`;
          const name = (pr?.name as string) ?? "Продуктът";
          throw new OrderError((inv.stock as number) > 0 ? `${name}: наличността е ${inv.stock} бр. Намалете количеството.` : `${name} временно е изчерпан.`, 409);
        }
        tracked.set(productId, units);
      }

      const [customer] = await tx`
        insert into customers (phone, first_name, last_name, email)
        values (${d.phone}, ${d.firstName}, ${d.lastName}, ${d.email || null})
        on conflict (phone) do update set first_name = excluded.first_name, last_name = excluded.last_name,
          email = coalesce(excluded.email, customers.email)
        returning id`;

      const [{ n }] = await tx`select nextval('order_number_seq') as n`;
      number = `LZ-${n}`;
      const [o] = await tx`insert into orders ${tx({
        number,
        public_token_hash: "pending",
        idempotency_key: d.idempotencyKey,
        customer_id: customer.id,
        customer: tx.json({ firstName: d.firstName, lastName: d.lastName, phone: d.phone, email: d.email || null }),
        shipping: tx.json({
          carrier: d.carrier,
          deliveryType: d.deliveryType,
          officeCode,
          officeName: d.deliveryType === "office" ? officeName : null,
          city: d.city,
          postcode: d.postcode || null,
          address: d.deliveryType === "address" ? d.address : null,
          addressNote: d.addressNote || null,
        }),
        order_status: "new",
        payment_method: d.payment,
        payment_status: d.payment === "cod" ? "cash_on_delivery" : "pending",
        subtotal_minor: q.subtotalMinor,
        discount_minor: q.discountMinor,
        shipping_minor: q.shippingMinor,
        cod_fee_minor: q.codFeeMinor,
        total_minor: q.totalMinor,
        discount_code: rule?.code ?? null,
        discreet: d.discreet,
        notes: d.notes || null,
        marketing_consent: d.marketing,
        terms_version: settings.store.termsVersion,
        source: d.consent.analytics || d.consent.marketing ? tx.json(d.attribution ?? {}) : null,
        client_meta: d.consent.marketing ? tx.json({ ip: ctx.ip, userAgent: ctx.userAgent ?? undefined, fbp: d.fbp, fbc: d.fbc }) : null,
      } as never)} returning id`;
      orderId = o.id as string;
      token.value = orderToken(orderId);
      token.hash = sha256(token.value);
      await tx`update orders set public_token_hash = ${token.hash} where id = ${orderId}`;

      await tx`insert into order_items ${tx(
        q.items.map((i) => ({
          order_id: orderId,
          offer_id: i.offer.id,
          offer_code: i.offer.code,
          sku: i.offer.sku,
          title: i.offer.title,
          units: i.offer.units,
          quantity: i.qty,
          unit_price_minor: i.unitMinor,
          line_total_minor: i.lineMinor,
        })) as never,
      )}`;

      await tx`insert into payments (order_id, provider, amount_minor, status)
        values (${orderId}, ${d.payment === "cod" ? "cod" : provider!.name}, ${q.totalMinor}, ${d.payment === "cod" ? "cash_on_delivery" : "pending"})`;

      await tx`insert into shipments (order_id, carrier, delivery_type, office_code, office_name, city, postcode, address, cod_minor)
        values (${orderId}, ${d.carrier}, ${d.deliveryType}, ${officeCode}, ${d.deliveryType === "office" ? officeName : null},
                ${d.city}, ${d.postcode || null}, ${d.deliveryType === "address" ? [d.address, d.addressNote].filter(Boolean).join(", ") : null},
                ${d.payment === "cod" ? q.totalMinor : 0})`;

      if (discount && "id" in discount) {
        await tx`update discount_codes set used_count = used_count + 1 where id = ${discount.id}`;
        await tx`insert into discount_redemptions (code_id, order_id, customer_phone) values (${discount.id}, ${orderId}, ${d.phone})`;
      }

      for (const [productId, units] of tracked) {
        const [after] = await tx`update inventory set stock = stock - ${units}, updated_at = now() where product_id = ${productId} returning stock`;
        await tx`insert into stock_movements (product_id, delta, reason, order_id, stock_after) values (${productId}, ${-units}, 'order', ${orderId}, ${after.stock as number})`;
      }

      if (settings.store.nextOrderPercent > 0) {
        const code = friendlyCode("LZ");
        await tx`insert into discount_codes (code, kind, value, usage_limit, per_customer_limit, active, note, source_order_id)
          values (${code}, 'percent', ${settings.store.nextOrderPercent}, 1, 1, true, ${"Следваща поръчка след " + number}, ${orderId})`;
        await tx`update orders set next_order_code = ${code} where id = ${orderId}`;
      }

      await addEvent(tx, orderId, "status", `Поръчката е създадена (${d.payment === "cod" ? "наложен платеж" : "карта"})`);
    });
  } catch (e) {
    if (e instanceof OrderError || e instanceof PricingError) throw e instanceof PricingError ? new OrderError(e.message) : e;
    // Паралелна повторна заявка със същия ключ
    if ((e as { code?: string }).code === "23505" && String((e as Error).message).includes("idempotency")) {
      const [r] = await db`select id, number from orders where idempotency_key = ${d.idempotencyKey}`;
      if (r) return replay(r.id as string, r.number as string);
    }
    throw e;
  }

  const order = (await loadOrder(db, { id: orderId }))!;
  await markCartRecovered(d.email);

  if (d.payment === "card") {
    const url = await startCardPayment(order.id);
    return { orderId, number, token: token.value, redirect: url, replay: false };
  }

  // Наложен платеж: поръчката е потвърдена при запис → известия + сървърно Purchase
  await Promise.allSettled([emailCustomer(order, "order_received"), emailAdminNewOrder(order), serverPurchase(order)]);
  if (settings.shipping.autoCreateWaybill) await createWaybill(orderId, null).catch(() => {}); // грешката се записва в integration_errors
  return { orderId, number, token: token.value, redirect: null, replay: false };
}

async function replay(orderId: string, number: string): Promise<CreateResult> {
  const order = (await loadOrder(sql(), { id: orderId }))!;
  const token = orderToken(orderId);
  if (order.paymentMethod === "card" && order.paymentStatus === "pending") {
    return { orderId, number, token, redirect: await startCardPayment(orderId), replay: true };
  }
  return { orderId, number, token, redirect: null, replay: true };
}

// Създава (или преизползва активна) платежна сесия за поръчка с карта
export async function startCardPayment(orderId: string): Promise<string> {
  const db = sql();
  const order = (await loadOrder(db, { id: orderId }))!;
  const provider = cardProvider();
  if (!provider) throw new OrderError("Плащането с карта временно не е налично", 503);
  if (order.payment?.reference) {
    const r = await provider.retrieve(order.payment.reference).catch(() => null);
    if (r?.status === "pending" && r.url) return r.url;
    if (r?.status === "paid") return `${siteUrl()}/porachka/uspeshna?t=${orderToken(orderId)}`;
  }
  const token = orderToken(orderId);
  const session = await provider.createCheckout({
    orderId,
    orderNumber: order.number,
    email: order.customer.email,
    items: order.items.map((i) => ({ name: i.title, quantity: i.quantity, unitMinor: i.unitMinor })),
    shippingMinor: order.shippingMinor,
    codFeeMinor: 0,
    discountMinor: order.discountMinor,
    totalMinor: order.totalMinor,
    successUrl: `${siteUrl()}/porachka/uspeshna?t=${token}`,
    cancelUrl: `${siteUrl()}/porachka?otkaz=${token}`,
  });
  await db`update payments set provider_reference = ${session.reference}, checkout_url = ${session.url} where id = ${order.payment!.id}`;
  await addEvent(db, orderId, "payment", "Създадена е платежна сесия", { reference: session.reference });
  return session.url;
}
