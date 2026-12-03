import type { Product, ShippingSettings } from "@/lib/types";
import { PackageSelector } from "../shared/PackageSelector";
import { AddToCartButton } from "../shared/AddToCartButton";
import { SelectedPrice } from "../shared/Price";
import { Assurances } from "../shared/Assurances";

export function StickyPurchasePanel({ product, shipping }: { product: Product; shipping: ShippingSettings }) {
  return (
    <div className="hidden md:block">
      <div className="rule mt-3" />
      <p className="mt-3 max-w-[60ch] text-[14px] leading-6 text-ink-soft">{product.subhead}</p>
      <SelectedPrice className="mt-2 font-serif text-[1.9rem]" />
      <div id="paketi-d" className="mt-3 scroll-mt-28">
        <PackageSelector name="pkg-desktop" compact />
      </div>
      <div className="mt-3 grid grid-cols-[1fr_auto] gap-3">
        <AddToCartButton id="main-cta-desktop" className="h-12 text-[15px]" />
        <AddToCartButton mode="checkout" variant="secondary" className="h-12 px-8 text-[15px]" label="Купи сега" />
      </div>
      <Assurances shipping={shipping} className="mt-3" />
    </div>
  );
}
