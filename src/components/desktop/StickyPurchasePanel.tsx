import type { Product, ShippingSettings } from "@/lib/types";
import { PackageSelector } from "../shared/PackageSelector";
import { AddToCartButton } from "../shared/AddToCartButton";
import { SelectedPrice } from "../shared/Price";
import { Assurances } from "../shared/Assurances";

export function StickyPurchasePanel({ product, shipping }: { product: Product; shipping: ShippingSettings }) {
  return (
    <div className="hidden md:block">
      <div className="rule mt-5" />
      <p className="mt-5 max-w-[46ch] text-[15px] leading-7 text-ink-soft">{product.subhead}</p>
      <SelectedPrice className="mt-4 font-serif text-[2.2rem]" />
      <div id="paketi-d" className="mt-6 scroll-mt-28">
        <PackageSelector name="pkg-desktop" />
      </div>
      <div className="mt-5 grid grid-cols-[1fr_auto] gap-3">
        <AddToCartButton id="main-cta-desktop" className="h-14 text-[15px]" />
        <AddToCartButton mode="checkout" className="h-14 !bg-ink px-6 text-[15px] hover:!bg-ink-soft" label="Купи сега" />
      </div>
      <Assurances shipping={shipping} className="mt-6" />
    </div>
  );
}
