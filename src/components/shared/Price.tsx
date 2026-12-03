"use client";
import { formatMoney } from "@/lib/money";
import { useSelectedOffer } from "./StoreProvider";

export function SelectedPrice({ className = "" }: { className?: string }) {
  const p = useSelectedOffer();
  return (
    <span className={`inline-flex items-baseline gap-3 ${className}`}>
      <span key={p.code} className="animate-fade font-bold tabular-nums">{formatMoney(p.priceMinor)}</span>
      {p.compareAtMinor && <s className="text-[0.6em] font-semibold text-ink-mute">{formatMoney(p.compareAtMinor)}</s>}
    </span>
  );
}

// „Пакет от 3 игри“ — от краткото описание на избрания пакет
export function SelectedPackLabel({ className = "" }: { className?: string }) {
  const p = useSelectedOffer();
  const n = p.short && /^\d+\s/.test(p.short) ? p.short : null;
  return <p className={className}>{n ? `Пакет от ${n}` : p.title}</p>;
}
