import Link from "next/link";
import { notFound } from "next/navigation";
import { hasDb, sql } from "@/lib/db/client";
import { getStore } from "@/lib/content/store";
import { loadOrder, deliveryLine } from "@/lib/orders/repo";
import { verifyOnReturn } from "@/lib/orders/payment";
import { formatMoney } from "@/lib/money";
import { carrierName } from "@/lib/shipping";
import { sha256 } from "@/lib/security/tokens";
import { PurchaseTracker } from "@/components/checkout/PurchaseTracker";
import { CopyCode } from "@/components/checkout/CopyCode";

export const dynamic = "force-dynamic";
export const metadata = { title: "Поръчката е приета", robots: { index: false, follow: false } };

// Достъп само със случаен токен (не с предвидим номер на поръчка)
export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  if (!t || t.length > 80 || !hasDb()) notFound();
  let order = await loadOrder(sql(), { tokenHash: sha256(t) });
  if (!order) notFound();
  if (order.paymentMethod === "card" && order.paymentStatus === "pending") {
    await verifyOnReturn(order.id).catch(() => null);
    order = (await loadOrder(sql(), { id: order.id }))!;
  }
  const { settings } = await getStore();
  const confirmed = order.paymentMethod === "cod" || order.paymentStatus === "paid";
  const s = order.shipping;

  return (
    <div className="shell pb-16 pt-10 md:grid md:grid-cols-12 md:gap-10 md:pt-20">
      <PurchaseTracker token={t} confirmed={confirmed} />
      <div className="md:col-span-6">
        <p className="eyebrow">Поръчка {order.number}</p>
        <h1 className="mt-4 text-[2.4rem] leading-[1.05] md:text-display-xl">
          {confirmed ? <>Благодарим, {order.customer.firstName}. <span className="italic text-wine">Поръчката е приета.</span></> : <>Очакваме <span className="italic text-wine">потвърждение на плащането</span></>}
        </h1>
        {!confirmed && (
          <p className="mt-6 border-l-2 border-gold bg-cream-deep px-4 py-3 text-sm">
            Платежният оператор още не е потвърдил плащането. Обикновено това отнема секунди — презаредете страницата след малко.
            {order.paymentStatus === "failed" && " Плащането е неуспешно — можете да опитате отново от страницата за поръчка."}
          </p>
        )}
        <div className="rule mt-8" />
        <dl className="mt-8 grid grid-cols-[150px_1fr] gap-y-3 text-[15px]">
          <dt className="text-ink-mute">Номер</dt>
          <dd className="font-medium">{order.number}</dd>
          <dt className="text-ink-mute">Доставка</dt>
          <dd>{carrierName(s.carrier)} — {deliveryLine(s)}<span className="block text-sm text-ink-mute">{settings.shipping.transitText}</span></dd>
          <dt className="text-ink-mute">Плащане</dt>
          <dd>{order.paymentMethod === "cod" ? `Наложен платеж — ${formatMoney(order.totalMinor)} при получаване` : order.paymentStatus === "paid" ? "Платено с карта" : "Карта — очаква потвърждение"}</dd>
        </dl>
        <p className="mt-8 max-w-md text-sm leading-6 text-ink-soft">
          {order.customer.email ? "Изпратихме потвърждение на посочения имейл. " : ""}Ще получите номер на товарителница, когато пратката бъде предадена на куриера.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href={`/prosledi-porachka?t=${encodeURIComponent(t)}`} className="btn-primary h-12 px-7">Проследи поръчката</Link>
          <Link href="/" className="btn-ghost h-12 px-7">Към началото</Link>
        </div>
      </div>

      <div className="mt-12 md:col-span-5 md:col-start-8 md:mt-0">
        {confirmed && order.nextOrderCode && settings.store.nextOrderPercent > 0 && (
          <div className="neon-panel rounded-[24px] p-7 text-snow">
            <p className="eyebrow text-gold-soft">За следващия път</p>
            <p className="mt-3 font-serif text-2xl leading-snug">−{settings.store.nextOrderPercent}% за следваща поръчка — еднократен код</p>
            <CopyCode code={order.nextOrderCode} />
          </div>
        )}
        <div className="mt-6 bg-cream-deep p-7">
          <h2 className="font-serif text-2xl">Обобщение</h2>
          <ul className="mt-3 divide-y divide-cream-line text-sm">
            {order.items.map((i) => (
              <li key={i.sku} className="flex justify-between py-3"><span>{i.title} × {i.quantity}</span><span className="tabular-nums">{formatMoney(i.lineMinor)}</span></li>
            ))}
          </ul>
          <dl className="mt-2 space-y-1.5 border-t border-cream-line pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-ink-soft">Междинна сума</dt><dd className="tabular-nums">{formatMoney(order.subtotalMinor)}</dd></div>
            {order.discountMinor > 0 && <div className="flex justify-between text-wine"><dt>Отстъпка {order.discountCode}</dt><dd className="tabular-nums">−{formatMoney(order.discountMinor)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ink-soft">Доставка</dt><dd className="tabular-nums">{order.shippingMinor ? formatMoney(order.shippingMinor) : "Безплатна"}</dd></div>
            {order.codFeeMinor > 0 && <div className="flex justify-between"><dt className="text-ink-soft">Такса наложен платеж</dt><dd className="tabular-nums">{formatMoney(order.codFeeMinor)}</dd></div>}
            <div className="flex items-baseline justify-between border-t border-ink/80 pt-3"><dt className="font-medium">Общо</dt><dd className="font-serif text-2xl tabular-nums">{formatMoney(order.totalMinor)}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  );
}
