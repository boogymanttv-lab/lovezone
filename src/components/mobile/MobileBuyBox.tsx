import type { Product, ShippingSettings } from "@/lib/types";
import { PackageSelector } from "../shared/PackageSelector";
import { AddToCartButton } from "../shared/AddToCartButton";
import { SelectedPrice } from "../shared/Price";
import { Assurances } from "../shared/Assurances";

// Мобилна йерархия: заглавие → цена → кратко описание → пакети → бутон в зоната на палеца.
export function MobileBuyBox({ product, shipping }: { product: Product; shipping: ShippingSettings }) {
  return (
    <div className="md:hidden">
      <SelectedPrice className="mt-3 font-serif text-[1.9rem]" />
      <p className="mt-3 text-[15px] leading-6 text-ink-soft">{product.subhead}</p>
      <div id="paketi" className="mt-7 scroll-mt-20">
        <PackageSelector name="pkg-mobile" compact />
      </div>
      <AddToCartButton id="main-cta-mobile" className="mt-5 h-14 w-full text-base" />
      <Assurances shipping={shipping} className="mt-5" />
    </div>
  );
}
