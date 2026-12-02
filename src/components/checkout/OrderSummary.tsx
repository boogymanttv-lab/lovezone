"use client";
import Image from "next/image";
import { formatMoney } from "@/lib/money";
import type { Offer } from "@/lib/types";
import { QtyStepper } from "../shared/CartContents";

type T = { subtotalMinor: number; discountMinor: number; shippingMinor: number; codFeeMinor: number; totalMinor: number };

export function SummaryLines({ lines, image, onQty }: { lines: { code: string; qty: number; offer: Offer; image?: string | null }[]; image?: string; onQty?: (code: string, n: number) => void }) {
  return (
    <ul className="divide-y divide-cream-line">
      {lines.map((l) => (
        <li key={l.code} className="flex items-center gap-3 py-3">
          <div className="relative h-[60px] w-[48px] shrink-0 overflow-hidden bg-cream-deep">
            {(l.image ?? image) && <Image src={(l.image ?? image)!} alt="" fill sizes="48px" className="object-cover" />}
            <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-wine px-1 text-[11px] font-semibold text-[#04121f]">{l.qty}</span>
          </div>
          <div className="flex-1">
            <p className="font-serif text-base leading-tight">{l.offer.title}</p>
            <p className="text-xs text-ink-mute">{l.offer.short}</p>
            {onQty && <div className="mt-1.5"><QtyStepper value={l.qty} label={l.offer.title} onChange={(n) => onQty(l.code, n)} /></div>}
          </div>
          <span className="text-sm tabular-nums">{formatMoney(l.offer.priceMinor * l.qty)}</span>
        </li>
      ))}
    </ul>
  );
}

export function SummaryTotals({ t, promoLabel, shippingKnown = true }: { t: T; promoLabel?: string; shippingKnown?: boolean }) {
  const row = (k: string, v: string, cls = "") => (
    <div className={`flex justify-between py-1 text-sm ${cls}`}>
      <span className="text-ink-soft">{k}</span>
      <span className="tabular-nums">{v}</span>
    </div>
  );
  return (
    <div className="border-t border-cream-line pt-3">
      {row("Междинна сума", formatMoney(t.subtotalMinor))}
      {t.discountMinor > 0 && row(`Отстъпка ${promoLabel ?? ""}`, "−" + formatMoney(t.discountMinor), "text-wine")}
      {row("Доставка", !shippingKnown ? "—" : t.shippingMinor ? formatMoney(t.shippingMinor) : "Безплатна")}
      {t.codFeeMinor > 0 && row("Такса наложен платеж", formatMoney(t.codFeeMinor))}
      <div className="mt-2 flex items-baseline justify-between border-t border-ink/80 pt-3">
        <span className="font-medium">Общо</span>
        <span className="font-serif text-[1.9rem] leading-none tabular-nums">{formatMoney(t.totalMinor)}</span>
      </div>
      <p className="mt-1 text-right text-[11px] text-ink-mute">Цените са в евро с включен ДДС</p>
    </div>
  );
}
