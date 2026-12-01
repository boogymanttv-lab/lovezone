import type { Content, Product } from "@/lib/types";

// Единственият <h1> на страницата — общ за мобилна и десктоп композиция (различни размери)
export function HeroTitle({ product, hero }: { product: Product; hero: Content["hero"] }) {
  return (
    <>
      <p className="eyebrow">{hero.eyebrow}{product.minAge ? ` · ${product.minAge}+` : ""}</p>
      <h1 className="mt-3 font-serif text-[2.35rem] leading-[1.04] md:mt-4 md:text-display-l">
        {hero.title} <span className="italic text-wine">{hero.accent}</span> {hero.titleEnd}
      </h1>
    </>
  );
}
