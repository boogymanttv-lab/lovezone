import Link from "next/link";
import { PageIntro } from "@/components/shared/PageIntro";
import { CatalogView } from "@/components/shared/CatalogView";
import { JsonLd } from "@/components/shared/JsonLd";
import { getStore } from "@/lib/content/store";
import { breadcrumbLd, buildMeta } from "@/lib/seo";

export const generateMetadata = () =>
  buildMeta({
    title: "Продукти — игри и подаръци за двойки | LoveZone",
    description: "Всички продукти на LoveZone на едно място: настолни игри и подаръци за двойки. Дискретна доставка с Еконт и Спиди, наложен платеж или карта.",
    path: "/magazин".replace("магазин", "magazin"),
  });

export default async function ShopPage() {
  const store = await getStore();
  const { catalog, categories } = store;
  return (
    <>
      <JsonLd data={breadcrumbLd("Продукти", "/magazin")} />
      <PageIntro
        eyebrow="Продукти"
        title={<>Всичко за <span className="neon-text italic">вашата вечер</span></>}
        lead="Игри и подаръци за двойки — във всяка поръчка можете да комбинирате различни продукти."
      />
      <CatalogView
        catalog={catalog}
        categories={categories}
        flagshipSlug={store.product.slug}
        empty={
          <div>
            <p className="max-w-xl font-serif text-[1.6rem] italic leading-snug">Подготвяме продуктите. Заповядайте отново скоро.</p>
            <Link href="/" className="btn-ghost mt-8 h-12 px-6 text-sm">Към началото</Link>
          </div>
        }
      />
    </>
  );
}
