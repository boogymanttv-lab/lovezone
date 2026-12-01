"use client";
import Image from "next/image";
import { formatMoney } from "@/lib/money";
import { usePassed } from "@/lib/use-passed";
import { AddToCartButton } from "../shared/AddToCartButton";
import { useSelectedOffer, useStore } from "../shared/StoreProvider";

export function ScrollTopBar() {
  const passed = usePassed("main-cta-desktop");
  const { product } = useStore();
  const p = useSelectedOffer();
  return (
    <div
      className={`fixed inset-x-0 top-0 z-[45] hidden border-b border-cream-line bg-cream transition-transform duration-300 ease-calm md:block ${passed ? "translate-y-0" : "-translate-y-full"}`}
      aria-hidden={!passed}
      inert={!passed}
    >
      <div className="shell flex h-[72px] items-center gap-4">
        <div className="relative h-12 w-10 overflow-hidden bg-cream-deep">
          {product.images[0] && <Image src={product.images[0].src} alt="" fill sizes="40px" className="object-cover" />}
        </div>
        <div className="flex-1">
          <p className="font-serif text-xl leading-tight">{product.name}</p>
          <p className="text-xs text-ink-mute">{p.title} · {p.short}</p>
        </div>
        <p key={p.code} className="animate-fade font-serif text-2xl tabular-nums">{formatMoney(p.priceMinor)}</p>
        <a href="#paketi-d" className="text-sm text-ink-soft underline decoration-gold underline-offset-4 hover:text-ink">Смени пакет</a>
        <AddToCartButton className="h-11 px-6 text-sm" />
      </div>
    </div>
  );
}
