import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { loadOrder, deliveryLine } from "@/lib/orders/repo";
import { nextStatuses, orderStatusLabel, paymentStatusLabel } from "@/lib/orders/status";
import { couriers } from "@/lib/shipping";
import { formatMoney } from "@/lib/money";
import { displayPhone } from "@/lib/validation/phone";
import { Badge, Btn, Card, Flash, Input, PageHead, Select, fmtDate, statusTone } from "@/components/admin/ui";
import { codCollectedAction, manualWaybillAction, noteAction, refundAction, resendEmailAction, statusAction, waybillAction } from "./actions";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const u = await requireAdmin("orders.view");
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = sql();
  const o = await loadOrder(db, { id });
  if (!o) notFound();
  const events = await db`select e.*, a.email as actor from order_events e left join admin_users a on a.id = e.actor_id where order_id = ${id} order by created_at desc`;
  const refunds = o.payment ? await db`select * from refunds where payment_id = ${o.payment.id} order by created_at desc` : [];
  const next = nextStatuses(o.orderStatus);
  const sh = o.shipment;
  const adapter = couriers[o.shipping.carrier];
  const canShip = can(u.role, "shipments.manage");
  const finance = can(u.role, "payments.view");
  const remaining = o.payment ? o.payment.amountMinor - o.payment.refundedMinor : 0;

  return (
    <>
      <PageHead
        title={o.number}
        sub={`Създадена ${fmtDate(o.createdAt)}`}
        actions={<><Badge tone={statusTone(o.orderStatus)}>{orderStatusLabel[o.orderStatus]}</Badge><Badge tone={statusTone(o.paymentStatus)}>{paymentStatusLabel[o.paymentStatus]}</Badge></>}
      />
      <Flash ok={sp.ok} err={sp.err} />
      <p className="-mt-4 mb-6 text-sm"><Link href="/admin/orders" className="underline">← Всички поръчки</Link></p>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card title="Продукти">
            <ul className="divide-y divide-cream-line text-sm">
              {o.items.map((i) => (
                <li key={i.sku} className="flex justify-between py-2"><span>{i.title} <span className="text-ink-mute">({i.sku})</span> × {i.quantity}</span><span className="tabular-nums">{formatMoney(i.lineMinor)}</span></li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-cream-line pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-ink-soft">Междинна сума</dt><dd>{formatMoney(o.subtotalMinor)}</dd></div>
              {o.discountMinor > 0 && <div className="flex justify-between text-wine"><dt>Отстъпка {o.discountCode}</dt><dd>−{formatMoney(o.discountMinor)}</dd></div>}
              <div className="flex justify-between"><dt className="text-ink-soft">Доставка</dt><dd>{formatMoney(o.shippingMinor)}</dd></div>
              {o.codFeeMinor > 0 && <div className="flex justify-between"><dt className="text-ink-soft">Такса НП</dt><dd>{formatMoney(o.codFeeMinor)}</dd></div>}
              <div className="flex justify-between border-t border-cream-line pt-2 font-semibold"><dt>Общо</dt><dd>{formatMoney(o.totalMinor)}</dd></div>
            </dl>
          </Card>

          <Card title="Клиент и доставка">
            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="font-medium">{o.customer.firstName} {o.customer.lastName}</p>
                <p><a href={`tel:${displayPhone(o.customer.phone)}`} className="underline">{displayPhone(o.customer.phone)}</a></p>
                {o.customer.email && <p><a href={`mailto:${o.customer.email}`} className="underline">{o.customer.email}</a></p>}
                <p className="mt-2 text-xs text-ink-mute">Маркетингово съгласие: {o.marketingConsent ? "да" : "не"}</p>
              </div>
              <div>
                <p className="font-medium">{adapter.name} · {o.shipping.deliveryType === "office" ? "офис/автомат" : "адрес"}</p>
                <p>{deliveryLine(o.shipping)}</p>
                {o.shipping.officeCode && <p className="text-xs text-ink-mute">Код на офис: {o.shipping.officeCode}</p>}
                {o.shipping.deliveryType === "office" && !o.shipping.officeCode && <p className="text-xs text-wine">Офисът е въведен ръчно — проверете го</p>}
                <p className="mt-2 text-xs">Опаковка: {o.discreet ? "неутрална" : "стандартна"}</p>
              </div>
            </div>
            {o.notes && <p className="mt-4 rounded-soft bg-cream p-3 text-sm"><b>Бележка от клиента:</b> {o.notes}</p>}
            {o.source && Object.keys(o.source).length > 0 && <p className="mt-3 text-xs text-ink-mute">Източник: {Object.entries(o.source).map(([k, v]) => `${k}=${v}`).join(", ")}</p>}
          </Card>

          <Card title="История">
            <ol className="space-y-3 text-sm">
              {events.map((e) => (
                <li key={e.id as number} className="border-l-2 border-cream-line pl-3">
                  <p>{e.message as string}</p>
                  <p className="text-xs text-ink-mute">{fmtDate(e.created_at as string)} · {(e.actor as string) ?? (e.type === "email" ? "система" : "система")}</p>
                </li>
              ))}
            </ol>
            <form action={noteAction} className="mt-4 flex gap-2">
              <input type="hidden" name="id" value={o.id} />
              <input name="note" placeholder="Вътрешна бележка…" className="h-10 flex-1 rounded-soft border border-cream-line px-3 text-sm" />
              <Btn variant="ghost">Добави</Btn>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          {can(u.role, "orders.manage") && next.length > 0 && (
            <Card title="Статус">
              <form action={statusAction} className="space-y-3">
                <input type="hidden" name="id" value={o.id} />
                <Select label="Нов статус" name="to">
                  {next.map((s) => <option key={s} value={s}>{orderStatusLabel[s]}</option>)}
                </Select>
                <Input label="Причина / коментар (по желание)" name="reason" />
                <Btn className="w-full">Запази статуса</Btn>
                <p className="text-xs text-ink-mute">„Предадена на куриер“ и „Доставена“ изпращат имейл на клиента. Отказът връща наличността.</p>
              </form>
            </Card>
          )}

          {canShip && sh && (
            <Card title="Товарителница">
              {sh.waybill ? (
                <div className="space-y-2 text-sm">
                  <p><b>{adapter.name} {sh.waybill}</b>{sh.manual && <span className="text-ink-mute"> (ръчно)</span>}</p>
                  {sh.costMinor !== null && <p className="text-ink-soft">Цена при куриера: {formatMoney(sh.costMinor)}</p>}
                  <p className="text-ink-soft">Наложен платеж: {formatMoney(sh.codMinor)}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {sh.trackingUrl && <a href={sh.trackingUrl} target="_blank" rel="noopener" className="btn-ghost h-9 px-3 text-xs">Проследи ↗</a>}
                    {!sh.manual && <a href={`/api/admin/shipments/${sh.id}/label`} target="_blank" className="btn-ghost h-9 px-3 text-xs">Етикет (PDF)</a>}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {sh.lastError && <p className="rounded-soft bg-wine-light p-2 text-xs text-wine">Последна грешка: {sh.lastError}</p>}
                  <form action={waybillAction}>
                    <input type="hidden" name="id" value={o.id} />
                    <Btn className="w-full" disabled={!adapter.configured()}>Създай товарителница през {adapter.name}</Btn>
                    {!adapter.configured() && <p className="mt-1 text-xs text-ink-mute">API на {adapter.name} не е настроен — използвайте ръчно въвеждане.</p>}
                  </form>
                  <form action={manualWaybillAction} className="space-y-2 border-t border-cream-line pt-4">
                    <input type="hidden" name="id" value={o.id} />
                    <Input label="Ръчно въведен номер (създаден в системата на куриера)" name="waybill" required />
                    <Btn variant="ghost" className="w-full">Запиши товарителница</Btn>
                  </form>
                </div>
              )}
            </Card>
          )}

          {finance && o.payment && (
            <Card title="Плащане">
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt className="text-ink-soft">Метод</dt><dd>{o.paymentMethod === "cod" ? "Наложен платеж" : `Карта (${o.payment.provider})`}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-soft">Статус</dt><dd>{paymentStatusLabel[o.payment.status]}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-soft">Сума</dt><dd>{formatMoney(o.payment.amountMinor)} EUR</dd></div>
                {o.payment.reference && <div className="flex justify-between gap-2"><dt className="text-ink-soft">Reference</dt><dd className="truncate font-mono text-xs">{o.payment.reference}</dd></div>}
                {o.payment.paidAt && <div className="flex justify-between"><dt className="text-ink-soft">Платено</dt><dd>{fmtDate(o.payment.paidAt)}</dd></div>}
                {o.payment.refundedMinor > 0 && <div className="flex justify-between text-wine"><dt>Възстановено</dt><dd>{formatMoney(o.payment.refundedMinor)}</dd></div>}
              </dl>
              {o.payment.status === "cash_on_delivery" && o.orderStatus === "delivered" && (
                <form action={codCollectedAction} className="mt-4 space-y-2 border-t border-cream-line pt-4">
                  <input type="hidden" name="id" value={o.id} />
                  <Input label="Бележка (напр. дата на превода от куриера)" name="note" />
                  <Btn variant="ghost" className="w-full">Отбележи наложения платеж като получен</Btn>
                </form>
              )}
              {can(u.role, "payments.refund") && remaining > 0 && ["paid", "collected", "partially_refunded"].includes(o.payment.status) && (
                <form action={refundAction} className="mt-4 space-y-2 border-t border-cream-line pt-4">
                  <input type="hidden" name="id" value={o.id} />
                  <Input label={`Сума за възстановяване (до ${formatMoney(remaining)})`} name="amount" defaultValue={(remaining / 100).toFixed(2).replace(".", ",")} required />
                  <Input label="Причина" name="reason" required />
                  <Select label="Начин" name="method">
                    {o.payment.provider !== "cod" && <option value="api">През платежния оператор (API)</option>}
                    <option value="manual">Ръчно (банков превод) — само записване</option>
                  </Select>
                  <Btn variant="danger" className="w-full">Възстанови сума</Btn>
                  <p className="text-xs text-ink-mute">Ръчният вариант само записва вече направен превод — не превежда пари.</p>
                </form>
              )}
              {refunds.length > 0 && (
                <ul className="mt-4 space-y-1 border-t border-cream-line pt-3 text-xs">
                  {refunds.map((r) => (
                    <li key={r.id as string}>{fmtDate(r.created_at as string)} — {formatMoney(r.amount_minor as number)} ({r.method === "api" ? "API" : "ръчно"}, {r.status as string}): {r.reason as string}</li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {can(u.role, "orders.manage") && o.customer.email && (
            <Card title="Имейли">
              <form action={resendEmailAction} className="flex gap-2">
                <input type="hidden" name="id" value={o.id} />
                <select name="template" className="h-10 flex-1 rounded-soft border border-cream-line px-2 text-sm">
                  <option value="order_received">Потвърждение на поръчката</option>
                  <option value="shipped">Пратката е изпратена</option>
                </select>
                <Btn variant="ghost">Изпрати</Btn>
              </form>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
