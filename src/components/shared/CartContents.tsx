"use client";
import Image from "next/image";
import Link from "next/link";
import { formatMoney } from "@/lib/money";
import { useCart } from "@/lib/cart-store";
import { track } from "@/lib/analytics/client";
import { useCartLines, useStore } from "./StoreProvider";

export function QtyStepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const b = "flex h-full w-9 items-center justify-center text-lg text-ink-soft transition-colors hover:text-wine disabled:opacity-30";
  return (
    <div className="inline-flex h-10 items-center rounded-lg border border-wine/40 bg-black/30" role="group" aria-label={`Количество за ${label}`}>
      <button type="button" className={b} onClick={() => onChange(value - 1)} aria-label={value === 1 ? "Премахни" : "Намали"}>−</button>
      <span className="w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className={b} disabled={value >= 10} onClick={() => onChange(value + 1)} aria-label="Увеличи">+</button>
    </div>
  );
}

export function FreeShippingMeter({ amountMinor, compact = false, note }: { amountMinor: number; compact?: boolean; note?: string }) {
  const { shipping } = useStore();
  if (shipping.freeOverMinor === null) return null;
  const left = Math.max(0, shipping.freeOverMinor - amountMinor);
  const pct = Math.min(100, (amountMinor / shipping.freeOverMinor) * 100);
  if (compact)
    return (
      <div>
        <p className="text-xs text-ink-soft">
          {left > 0 ? <>Още <b className="font-semibold text-ink">{formatMoney(left)}</b> до безплатна доставка</> : <span className="font-semibold text-wine">Доставката е безплатна</span>}
          {note ? <span className="text-ink-mute"> · {note}</span> : null}
        </p>
        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10" aria-hidden>
          <div className="h-full rounded-full bg-wine transition-[width] duration-700 ease-calm" style={{ width: `${Math.max(pct, 4)}%` }} />
        </div>
      </div>
    );
  return (
    <div className="rounded-[6px] border border-wine/30 bg-wine/10 px-4 py-3">
      <p className="text-[13px] text-ink-soft">
        {left > 0 ? <>Още <b className="font-semibold text-ink">{formatMoney(left)}</b> до безплатна доставка</> : <span className="font-semibold text-wine">Доставката е безплатна</span>}
      </p>
      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-black/50" aria-hidden>
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#8f1239] via-wine to-gold transition-[width] duration-700 ease-calm"
          style={{ width: `${Math.max(pct, 4)}%` }}
        />
      </div>
    </div>
  );
}

export function CartContents({ onClose }: { onClose: () => void }) {
  const lines = useCartLines();
  const setQty = useCart((s) => s.setQty);
  const subtotal = lines.reduce((s, l) => s + l.offer.priceMinor * l.qty, 0);

  if (!lines.length)
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <span aria-hidden className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-wine/50 text-2xl text-wine">♡</span>
        <p className="font-serif text-2xl">Количката е празна</p>
        <p className="mt-2 text-sm text-ink-soft">Изберете пакет, за да започнете.</p>
        <a href="/#produkt" onClick={onClose} className="btn-primary mt-6 h-12 px-8">Към пакетите</a>
      </div>
    );

  return (
    <>
      <div className="px-5 pt-1 md:px-6"><FreeShippingMeter amountMinor={subtotal} /></div>
      <ul className="flex-1 space-y-3 overflow-y-auto px-5 py-4 md:px-6">
        {lines.map((l) => (
          <li key={l.code} className="flex gap-4 rounded-[6px] border border-white/10 bg-white/[0.04] p-3">
            <div className="relative h-24 w-[76px] shrink-0 overflow-hidden rounded-[6px] bg-cream-deep ring-1 ring-wine/40">
              {l.image && <Image src={l.image} alt="" fill sizes="76px" className="object-cover" />}
            </div>
            <div className="flex flex-1 flex-col">
              <div className="flex justify-between gap-3">
                <div>
                  <p className="font-serif text-base font-semibold leading-tight">{l.offer.title}</p>
                  <p className="mt-0.5 text-xs text-ink-mute">{[l.productName !== l.offer.title ? l.productName : "", l.offer.short].filter(Boolean).join(" · ")}</p>
                </div>
                <p className="text-sm font-semibold tabular-nums text-ink">{formatMoney(l.offer.priceMinor * l.qty)}</p>
              </div>
              <div className="mt-auto flex items-center justify-between pt-2">
                <QtyStepper value={l.qty} label={l.offer.title} onChange={(n) => setQty(l.code, n)} />
                <button type="button" className="text-xs text-ink-mute underline underline-offset-4 transition-colors hover:text-wine" onClick={() => setQty(l.code, 0)}>Премахни</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="border-t border-wine/25 px-5 pb-safe pt-4 md:px-6 md:pb-6">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-ink-soft">Междинна сума</span>
          <span className="font-serif text-3xl font-bold text-ink tabular-nums">{formatMoney(subtotal)}</span>
        </div>
        <p className="mt-1 text-xs text-ink-mute">Доставката и отстъпките се изчисляват при поръчка.</p>
        <Link
          href="/porachka"
          onClick={() => {
            track.beginCheckout(lines, subtotal);
            onClose();
          }}
          className="btn-primary mb-4 mt-4 h-14 w-full text-base"
        >
          Към поръчка <span aria-hidden>→</span>
        </Link>
      </div>
    </>
  );
}
