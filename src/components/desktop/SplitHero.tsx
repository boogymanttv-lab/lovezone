import type { StoreData } from "@/lib/types";
import { ProductGallery } from "../shared/ProductGallery";
import { HeroTitle } from "../shared/HeroTitle";
import { StickyPurchasePanel } from "./StickyPurchasePanel";
import { MobileBuyBox } from "../mobile/MobileBuyBox";

// Мобилен: галерия на цяла ширина + MobileBuyBox. Десктоп: асиметрично 55/45 със sticky панел.
export function SplitHero({ store }: { store: StoreData }) {
  const { product } = store;
  const shipping = store.settings.shipping;
  return (
    <section id="produkt" aria-label={product.name} className="md:shell md:grid md:grid-cols-[55fr_45fr] md:gap-14 md:pt-10 lg:gap-20">
      <ProductGallery video={product.video} />
      <div>
        <div className="px-5 pt-6 md:sticky md:top-[96px] md:px-0 md:pt-0">
          <HeroTitle product={product} hero={store.content.hero} />
          <MobileBuyBox product={product} shipping={shipping} />
          <StickyPurchasePanel product={product} shipping={shipping} />
        </div>
      </div>
    </section>
  );
}
