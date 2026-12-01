"use client";
import Image from "next/image";
import Link from "next/link";
import { formatMoney } from "@/lib/money";
import { useCart } from "@/lib/cart-store";
import { track } from "@/lib/analytics/client";
import { useCartLines, useStore } from "./StoreProvider";

export function QtyStepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex h-10 items-center rounded-soft border border-cream-line" role="group" aria-label={`Количество за ${label}`}>
      <button type="button" className="h-full w-10 text-lg text-ink-soft hover:text-wine" onClick={() => onChange(value - 1)} aria-label={value === 1 ? "Премахни" : "Намали"}>−</button>
      <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className="h-full w-10 text-lg text-ink-soft hover:text-wine disabled:opacity-30" disabled={value >= 10} onClick={() => onChange(value + 1)} aria-label="Увеличи">+</button>
    </div>
  );
}

export function FreeShippingMeter({ amountMinor }: { amountMinor: number }) {
  const { shipping } = useStore();
  if (shipping.freeOverMinor === null) return null;
  const left = Math.max(0, shipping.freeOverMinor - amountMinor);
  const pct = Math.min(100, (amountMinor / shipping.freeOverMinor) * 100);
  return (
    <div>
      <p className="text-[13px] text-ink-soft">
        {left > 0 ? <>Още <b className="font-semibold text-ink">{formatMoney(left)}</b> до безплатна доставка</> : <span className="text-wine">Доставката е безплатна</span>}
      </p>
      <div className="mt-2 h-[3px] w-full bg-cream-line" aria-hidden>
        <div className="h-full bg-gold transition-[width] duration-500 ease-calm" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function CartContents({ onClose }: { onClose: () => void }) {
  const { product } = useStore();
  const lines = useCartLines();
  const setQty = useCart((s) => s.setQty);
  const subtotal = lines.reduce((s, l) => s + l.offer.priceMinor * l.qty, 0);

  if (!lines.length)
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <p className="font-serif text-2xl">Количката е празна</p>
        <p className="mt-2 text-sm text-ink-soft">Изберете пакет, за да започнете.</p>
        <a href="/#produkt" onClick={onClose} className="btn-primary mt-6 h-12 px-8">Към пакетите</a>
      </div>
    );

  return (
    <>
      <div className="px-5 pt-1 md:px-7"><FreeShippingMeter amountMinor={subtotal} /></div>
      <ul className="flex-1 divide-y divide-cream-line overflow-y-auto px-5 md:px-7">
        {lines.map((l) => (
          <li key={l.code} className="flex gap-4 py-5">
            <div className="relative h-24 w-[76px] shrink-0 overflow-hidden bg-cream-deep">
              {product.images[0] && <Image src={product.images[0].src} alt="" fill sizes="76px" className="object-cover" />}
            </div>
            <div className="flex flex-1 flex-col">
              <div className="flex justify-between gap-3">
                <div>
                  <p className="font-serif text-lg leading-tight">{l.offer.title}</p>
                  <p className="mt-0.5 text-xs text-ink-mute">{l.offer.short}</p>
                </div>
                <p className="text-sm font-medium tabular-nums">{formatMoney(l.offer.priceMinor * l.qty)}</p>
              </div>
              <div className="mt-auto flex items-center justify-between pt-2">
                <QtyStepper value={l.qty} label={l.offer.title} onChange={(n) => setQty(l.code, n)} />
                <button type="button" className="text-xs text-ink-mute underline underline-offset-4 hover:text-wine" onClick={() => setQty(l.code, 0)}>Премахни</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="border-t border-cream-line px-5 pb-safe pt-4 md:px-7 md:pb-7">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-ink-soft">Междинна сума</span>
          <span className="font-serif text-2xl tabular-nums">{formatMoney(subtotal)}</span>
        </div>
        <p className="mt-1 text-xs text-ink-mute">Доставката и отстъпките се изчисляват при поръчка.</p>
        <Link
          href="/porachka"
          onClick={() => {
            track.beginCheckout(lines, subtotal);
            onClose();
          }}
          className="btn-primary mb-4 mt-4 h-12 w-full text-[15px]"
        >
          Към поръчка
        </Link>
      </div>
    </>
  );
}
