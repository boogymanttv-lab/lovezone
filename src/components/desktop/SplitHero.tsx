import type { StoreData } from "@/lib/types";
import { ProductGallery } from "../shared/ProductGallery";
import { HeroTitle } from "../shared/HeroTitle";
import { Rating } from "../shared/Rating";
import { StickyPurchasePanel } from "./StickyPurchasePanel";
import { MobileBuyBox } from "../mobile/MobileBuyBox";

// Продуктов блок: малинов градиент, преливащ в черно. Мобилен: галерия отгоре + MobileBuyBox. Десктоп: 2 колони.
export function SplitHero({ store }: { store: StoreData }) {
  const { product } = store;
  const shipping = store.settings.shipping;
  return (
    <section id="produkt" aria-label={product.name} className="hero-grad pb-8 md:pb-12">
      <div className="md:shell md:grid md:grid-cols-[48fr_52fr] md:items-start md:gap-12 md:pt-10 lg:gap-16">
        <div className="md:pl-6 lg:pl-12">
          <ProductGallery video={product.video} />
        </div>
        <div className="px-5 pt-6 md:px-0 md:pt-0">
          <HeroTitle product={product} hero={store.content.hero} />
          <Rating reviews={store.reviews} />
          <MobileBuyBox product={product} shipping={shipping} />
          <StickyPurchasePanel product={product} shipping={shipping} />
        </div>
      </div>
    </section>
  );
}
