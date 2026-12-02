import Link from "next/link";
import { PageIntro } from "@/components/shared/PageIntro";
import { ProductCard } from "@/components/shared/ProductCard";
import { CategoryChips } from "@/components/shared/CategoryChips";
import { JsonLd } from "@/components/shared/JsonLd";
import { getStore } from "@/lib/content/store";
import { countByCategory, topLevel } from "@/lib/catalog/tree";
import { breadcrumbLd, buildMeta } from "@/lib/seo";

export const generateMetadata = () =>
  buildMeta({
    title: "Продукти — игри и подаръци за двойки | LoveZone",
    description: "Всички продукти на LoveZone на едно място: настолни игри и подаръци за двойки. Дискретна доставка с Еконт и Спиди.",
    path: "/magazин".replace("магазин", "magazin"),
  });

export default async function ShopPage() {
  const store = await getStore();
  const { catalog, categories } = store;
  const counts = countByCategory(catalog, categories);
  const chips = topLevel(categories).filter((c) => (counts.get(c.id) ?? 0) > 0);
  return (
    <>
      <JsonLd data={breadcrumbLd("Продукти", "/magazin")} />
      <PageIntro
        eyebrow="Продукти"
        title={<>Всичко за <span className="neon-text italic">вашата вечер</span></>}
        lead="Игри и подаръци за двойки — във всяка поръчка можете да комбинирате различни продукти."
      />
      <CategoryChips items={chips} />
      {catalog.length ? (
        <ul className="shell mt-8 grid grid-cols-2 gap-3 md:mt-10 md:grid-cols-4 md:gap-5 xl:grid-cols-5">
          {catalog.map((c, i) => (
            <li key={c.product.id}><ProductCard entry={c} flagshipSlug={store.product.slug} priority={i < 4} /></li>
          ))}
        </ul>
      ) : (
        <div className="shell mt-12">
          <p className="max-w-xl font-serif text-[1.6rem] italic leading-snug">Подготвяме продуктите. Заповядайте отново скоро.</p>
          <Link href="/" className="btn-ghost mt-8 h-12 px-6 text-sm">Към началото</Link>
        </div>
      )}
    </>
  );
}
