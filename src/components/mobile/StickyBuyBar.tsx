"use client";
import { formatMoney } from "@/lib/money";
import { usePassed } from "@/lib/use-passed";
import { useCart } from "@/lib/cart-store";
import { AddToCartButton } from "../shared/AddToCartButton";
import { useSelectedOffer } from "../shared/StoreProvider";

export function StickyBuyBar() {
  const passed = usePassed("main-cta-mobile");
  const open = useCart((s) => s.open);
  const p = useSelectedOffer();
  const show = passed && !open;
  return (
    <div
      className={`fixed inset-x-0 bottom-[calc(58px+env(safe-area-inset-bottom))] z-[49] border-t border-cream-line bg-cream/90 shadow-[0_-10px_40px_-12px_rgba(40,190,255,.45)] backdrop-blur-xl transition-transform duration-300 ease-calm md:hidden ${show ? "translate-y-0" : "translate-y-[calc(100%+58px+env(safe-area-inset-bottom))]"}`}
      aria-hidden={!show}
      inert={!show}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] text-ink-mute">{p.title} · {p.short}</p>
          <p key={p.code} className="animate-fade font-serif text-[22px] leading-tight tabular-nums">{formatMoney(p.priceMinor)}</p>
        </div>
        <AddToCartButton mode="checkout" className="h-12 px-7 text-[15px]" />
      </div>
    </div>
  );
}
