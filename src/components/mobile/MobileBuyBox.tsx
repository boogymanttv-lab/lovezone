import type { Product, ShippingSettings } from "@/lib/types";
import { PackageSelector } from "../shared/PackageSelector";
import { AddToCartButton } from "../shared/AddToCartButton";
import { SelectedPrice } from "../shared/Price";
import { Assurances } from "../shared/Assurances";

// Мобилна йерархия: заглавие → звезди → описание → цена → пакети → бутони → отметки.
export function MobileBuyBox({ product, shipping }: { product: Product; shipping: ShippingSettings }) {
  return (
    <div className="md:hidden">
      <p className="mt-3 text-[14px] leading-[1.45] text-ink">{product.subhead}</p>
      <SelectedPrice className="mt-3 text-[1.9rem]" />
      <div id="paketi" className="mt-3 scroll-mt-20">
        <PackageSelector name="pkg-mobile" />
      </div>
      <div className="mt-4 grid grid-cols-[1.5fr_1fr] gap-2.5">
        <AddToCartButton id="main-cta-mobile" className="h-12 text-[15px]" />
        <AddToCartButton mode="checkout" variant="secondary" className="h-12 text-[15px]" label="Купи сега" />
      </div>
      <Assurances shipping={shipping} className="mt-5" />
    </div>
  );
}
