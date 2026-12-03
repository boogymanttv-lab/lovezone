import type { Content, Product } from "@/lib/types";

// Единственият <h1> на страницата — общ за мобилна и десктоп композиция
export function HeroTitle({ hero }: { product: Product; hero: Content["hero"] }) {
  return (
    <>
      <p className="eyebrow">{hero.eyebrow}</p>
      <h1 className="mt-2 font-sans text-[1.9rem] font-bold leading-[1.1] md:text-[2.15rem]">
        {hero.title} <span className="italic text-gold">{hero.accent}</span> {hero.titleEnd}
      </h1>
    </>
  );
}
