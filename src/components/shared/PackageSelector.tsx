"use client";
import { formatMoney } from "@/lib/money";
import { useCart } from "@/lib/cart-store";
import { track } from "@/lib/analytics/client";
import { useSelectedOffer, useStore } from "./StoreProvider";

export function PackageSelector({ name, compact = false }: { name: string; compact?: boolean }) {
  const { offers } = useStore();
  const current = useSelectedOffer();
  const select = useCart((s) => s.select);

  return (
    <fieldset>
      <legend className="eyebrow mb-3">Изберете пакет</legend>
      <div className="space-y-2.5">
        {offers.map((p) => {
          const active = p.code === current.code;
          return (
            <label
              key={p.code}
              className={`relative flex cursor-pointer items-start gap-4 rounded-soft border bg-white/60 transition-all duration-300 ease-calm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-wine ${
                compact ? "px-4 py-3.5" : "px-5 py-4"
              } ${active ? "border-wine bg-white shadow-[0_0_0_1px_theme(colors.wine.DEFAULT)]" : "border-cream-line hover:border-ink/30"}`}
            >
              <input
                type="radio"
                name={name}
                value={p.code}
                checked={active}
                onChange={() => {
                  select(p.code);
                  track.selectItem(p);
                }}
                className="sr-only"
              />
              <span aria-hidden className={`mt-1 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors ${active ? "border-wine" : "border-ink/30"}`}>
                <span className={`h-2 w-2 rounded-full bg-wine transition-transform duration-300 ease-calm ${active ? "scale-100" : "scale-0"}`} />
              </span>
              <span className="flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-serif text-[21px] leading-tight">{p.title}</span>
                  <span className="shrink-0 text-right">
                    {p.compareAtMinor && <s className="mr-2 text-xs text-ink-mute" aria-label={`Предишна цена ${formatMoney(p.compareAtMinor)}`}>{formatMoney(p.compareAtMinor)}</s>}
                    <span className="font-medium tabular-nums">{formatMoney(p.priceMinor)}</span>
                  </span>
                </span>
                <span className={`grid text-[13px] leading-5 text-ink-soft transition-[grid-template-rows,opacity] duration-300 ease-calm ${active || !compact ? "mt-1 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <span className="overflow-hidden">
                    {p.short && <span className="font-medium text-ink">{p.short}. </span>}
                    {p.description}
                    {p.compareAtMinor && <span className="text-wine"> Спестявате {formatMoney(p.compareAtMinor - p.priceMinor)}.</span>}
                  </span>
                </span>
              </span>
              {p.badge && <span className="absolute -top-2 right-4 bg-gold px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">{p.badge}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
