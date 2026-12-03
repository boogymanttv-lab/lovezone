import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ProductGallery } from "@/components/shared/ProductGallery";
import { PackageSelector } from "@/components/shared/PackageSelector";
import { AddToCartButton } from "@/components/shared/AddToCartButton";
import { SelectedPrice } from "@/components/shared/Price";
import { Assurances } from "@/components/shared/Assurances";
import { ProductCard } from "@/components/shared/ProductCard";
import { JsonLd } from "@/components/shared/JsonLd";
import { ProductScope } from "@/components/shared/StoreProvider";
import { StickyBuyBar } from "@/components/mobile/StickyBuyBar";
import { ViewItem } from "@/components/shared/ViewItem";
import { getStore } from "@/lib/content/store";
import { categoryPath } from "@/lib/catalog/paths";
import { trail } from "@/lib/catalog/tree";
import { buildMeta, productLd } from "@/lib/seo";

export const dynamicParams = true;
export const generateStaticParams = async () => [];

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const { slug } = await params;
  const { catalog } = await getStore();
  const entry = catalog.find((c) => c.product.slug === slug);
  if (!entry) return buildMeta({ title: "Продуктът не е намерен", description: "", path: `/produkt/${slug}`, noindex: true });
  const p = entry.product;
  return buildMeta({
    title: p.seoTitle || `${p.fullName} | LoveZone`,
    description: p.seoDescription || (p.shortText || p.subhead || p.description).slice(0, 155),
    path: `/produkt/${p.slug}`,
    image: p.images[0]?.src,
  });
}

// Страница на продукт от каталога. Водещият продукт има своя подробна страница на /produkt.
export default async function CatalogProductPage({ params }: P) {
  const { slug } = await params;
  const store = await getStore();
  if (slug === store.product.slug) permanentRedirect("/produkt");
  const entry = store.catalog.find((c) => c.product.slug === slug);
  if (!entry) notFound();
  const { product } = entry;
  const crumbs = trail(store.categories, product.categoryId);
  const related = store.catalog.filter((c) => c.product.id !== product.id && (product.categoryId ? c.product.categoryId === product.categoryId : true)).slice(0, 4);
  const paragraphs = product.description.split(/\n{2,}/).map((t) => t.trim()).filter(Boolean);
  return (
    <ProductScope productId={product.id}>
      <JsonLd data={productLd(store, entry)} />
      <ViewItem />
      <div className="hero-grad pb-8 md:pb-12">
      <div className="shell pt-6 md:pt-8">
        <nav aria-label="Път" className="text-[13px] text-ink-mute">
          <Link href="/magazin" className="hover:text-ink">Продукти</Link>
          {crumbs.map((c) => (
            <span key={c.id}> / <Link href={categoryPath(c.slug)} className="hover:text-ink">{c.name}</Link></span>
          ))}
        </nav>
      </div>
      <section aria-label={product.name} className="md:shell md:grid md:grid-cols-[48fr_52fr] md:items-start md:gap-12 md:pt-8 lg:gap-16">
        <ProductGallery video={product.video} images={product.images} />
        <div className="px-5 pt-6 md:px-0 md:pt-0">
          <h1 className="mt-0 font-sans text-[1.9rem] font-bold leading-[1.1] md:text-[2.15rem]">{product.fullName || product.name}</h1>
          <SelectedPrice className="mt-3 text-[1.9rem] md:text-[2rem]" />
          {product.subhead && <p className="mt-3 max-w-[52ch] text-[14px] leading-[1.45] text-ink">{product.subhead}</p>}
          <div id="paketi" className="mt-4 scroll-mt-24">
            <PackageSelector name="pkg-product" />
          </div>
          <div className="mt-4 grid grid-cols-[1.5fr_1fr] gap-3">
            <AddToCartButton id="main-cta-mobile" className="h-12 text-[15px] md:h-11" />
            <AddToCartButton mode="checkout" variant="secondary" className="h-12 px-6 text-[15px] md:h-11" label="Купи сега" />
          </div>
          <Assurances shipping={store.settings.shipping} className="mt-5" />
        </div>
      </section>
      </div>
      {paragraphs.length > 0 && (
        <section className="shell mt-10 md:mt-14" aria-label="Описание">
          <div className="rule mb-5" />
          <div className="prose-lz space-y-4">{paragraphs.map((t, i) => <p key={i}>{t}</p>)}</div>
        </section>
      )}
      {related.length > 0 && (
        <section className="shell mt-14 md:mt-20" aria-labelledby="oshte-h">
          <h2 id="oshte-h" className="text-[1.6rem] leading-tight md:text-display-l">Още от магазина</h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
            {related.map((c) => (
              <li key={c.product.id}><ProductCard entry={c} flagshipSlug={store.product.slug} /></li>
            ))}
          </ul>
        </section>
      )}
      <StickyBuyBar />
    </ProductScope>
  );
}
