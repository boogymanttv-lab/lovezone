import type { Product, ShippingSettings } from "@/lib/types";
import { PackageSelector } from "../shared/PackageSelector";
import { AddToCartButton } from "../shared/AddToCartButton";
import { SelectedPrice } from "../shared/Price";
import { Assurances } from "../shared/Assurances";

export function StickyPurchasePanel({ product, shipping }: { product: Product; shipping: ShippingSettings }) {
  return (
    <div className="hidden md:block">
      <p className="mt-2 max-w-[52ch] text-[14px] leading-[1.45] text-ink">{product.subhead}</p>
      <SelectedPrice className="mt-3 text-[2rem]" />
      <div id="paketi-d" className="mt-3 scroll-mt-28">
        <PackageSelector name="pkg-desktop" />
      </div>
      <div className="mt-4 grid grid-cols-[1.7fr_1fr] gap-3">
        <AddToCartButton id="main-cta-desktop" className="h-11 text-[15px]" />
        <AddToCartButton mode="checkout" variant="secondary" className="h-11 px-8 text-[15px]" label="Купи сега" />
      </div>
      <Assurances shipping={shipping} className="mt-5" />
    </div>
  );
}
