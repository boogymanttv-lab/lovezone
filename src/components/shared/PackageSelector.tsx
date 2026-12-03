"use client";
import { formatMoney } from "@/lib/money";
import { useCart } from "@/lib/cart-store";
import { track } from "@/lib/analytics/client";
import { useScopeOffers, useSelectedOffer } from "./StoreProvider";

export function PackageSelector({ name, compact = false }: { name: string; compact?: boolean }) {
  const offers = useScopeOffers();
  const current = useSelectedOffer();
  const select = useCart((s) => s.select);

  return (
    <fieldset>
      <legend className="eyebrow mb-2.5">Изберете пакет</legend>
      <div className="space-y-3">
        {offers.map((p) => {
          const active = p.code === current.code;
          return (
            <label
              key={p.code}
              className={`relative flex cursor-pointer items-center gap-4 rounded-[30px] border bg-black/35 transition-colors duration-200 ease-calm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold ${
                compact ? "px-4 py-2.5" : "px-5 py-3"
              } ${active ? "border-gold" : "border-white/25 hover:border-white/50"}`}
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
              <span aria-hidden className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border bg-black/50 transition-colors ${active ? "border-wine" : "border-white/30"}`}>
                <span className={`h-[10px] w-[10px] rounded-full bg-wine transition-transform duration-200 ease-calm ${active ? "scale-100" : "scale-0"}`} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold uppercase leading-tight md:text-[16px]">{p.title}</span>
                <span className={`grid text-[11.5px] leading-[1.35] text-ink-soft transition-[grid-template-rows,opacity] duration-300 ease-calm ${active || !compact ? "mt-0.5 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <span className="overflow-hidden">
                    {p.short && <span className="font-semibold text-ink">{p.short}. </span>}
                    {p.description}
                    {p.compareAtMinor && <span className="block font-semibold text-ink">Спестявате {formatMoney(p.compareAtMinor - p.priceMinor)}</span>}
                  </span>
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end text-right">
                <span className="text-[16px] font-bold tabular-nums md:text-[17px]">{formatMoney(p.priceMinor)}</span>
                {p.compareAtMinor && <s className="text-[11px] font-semibold text-ink-mute" aria-label={`Предишна цена ${formatMoney(p.compareAtMinor)}`}>{formatMoney(p.compareAtMinor)}</s>}
              </span>
              {p.badge && <span className="absolute -top-2.5 right-12 rounded-full border border-gold bg-[#06161d] px-3 py-[1px] text-[10px] font-medium text-gold">{p.badge}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
