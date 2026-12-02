import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/shared/PageIntro";
import { ProductCard } from "@/components/shared/ProductCard";
import { CategoryChips } from "@/components/shared/CategoryChips";
import { JsonLd } from "@/components/shared/JsonLd";
import { getStore } from "@/lib/content/store";
import { categoryPath } from "@/lib/catalog/paths";
import { childrenOf, countByCategory, productsIn, trail } from "@/lib/catalog/tree";
import { breadcrumbLd, buildMeta } from "@/lib/seo";

export const dynamicParams = true;
export const generateStaticParams = async () => [];

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const { slug } = await params;
  const { categories, catalog } = await getStore();
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) return buildMeta({ title: "Категорията не е намерена", description: "", path: categoryPath(slug), noindex: true });
  return buildMeta({
    title: cat.seoTitle || `${cat.name} | LoveZone`,
    description: cat.seoDescription || cat.description.slice(0, 155) || `${cat.name} от LoveZone — дискретна доставка с Еконт и Спиди.`,
    path: categoryPath(cat.slug),
    noindex: productsIn(catalog, categories, cat.id).length === 0, // празна категория не се индексира
    image: cat.image || undefined,
  });
}

export default async function CategoryPage({ params }: P) {
  const { slug } = await params;
  const store = await getStore();
  const { categories, catalog } = store;
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) notFound();
  const list = productsIn(catalog, categories, cat.id);
  const counts = countByCategory(catalog, categories);
  const subs = childrenOf(categories, cat.id).filter((c) => (counts.get(c.id) ?? 0) > 0);
  const path = trail(categories, cat.id);
  const parent = path.length > 1 ? path[path.length - 2] : null;
  return (
    <>
      <JsonLd data={breadcrumbLd(cat.name, categoryPath(cat.slug))} />
      <PageIntro eyebrow={parent ? parent.name : "Категория"} title={cat.name} lead={cat.description || undefined} />
      {cat.image && (
        <div className="shell mt-6">
          <div className="relative aspect-[16/6] w-full overflow-hidden rounded-soft border border-cream-line">
            <Image src={cat.image} alt={cat.name} fill sizes="(min-width: 1200px) 1100px, 100vw" className="object-cover" />
          </div>
        </div>
      )}
      <CategoryChips items={subs} active={null} allLabel="Всички" showAll={false} />
      {list.length ? (
        <ul className="shell mt-8 grid grid-cols-2 gap-3 md:mt-10 md:grid-cols-4 md:gap-5 xl:grid-cols-5">
          {list.map((c, i) => (
            <li key={c.product.id}><ProductCard entry={c} flagshipSlug={store.product.slug} priority={i < 4} /></li>
          ))}
        </ul>
      ) : (
        <div className="shell mt-12">
          <p className="max-w-xl font-serif text-[1.6rem] italic leading-snug">Скоро тук ще има продукти.</p>
          <Link href="/magazin" className="btn-ghost mt-8 h-12 px-6 text-sm">Към продуктите</Link>
        </div>
      )}
    </>
  );
}
