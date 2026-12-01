"use client";
import { formatMoney } from "@/lib/money";
import { useSelectedOffer } from "./StoreProvider";

export function SelectedPrice({ className = "" }: { className?: string }) {
  const p = useSelectedOffer();
  return (
    <span className={`inline-flex items-baseline gap-3 ${className}`}>
      <span key={p.code} className="animate-fade tabular-nums">{formatMoney(p.priceMinor)}</span>
      {p.compareAtMinor && <s className="text-[0.55em] text-ink-mute">{formatMoney(p.compareAtMinor)}</s>}
    </span>
  );
}
