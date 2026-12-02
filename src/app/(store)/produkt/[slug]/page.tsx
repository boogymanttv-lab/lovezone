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
      <div className="shell pt-6 md:pt-8">
        <nav aria-label="Път" className="text-[13px] text-ink-mute">
          <Link href="/magazin" className="hover:text-ink">Продукти</Link>
          {crumbs.map((c) => (
            <span key={c.id}> / <Link href={categoryPath(c.slug)} className="hover:text-ink">{c.name}</Link></span>
          ))}
        </nav>
      </div>
      <section aria-label={product.name} className="md:shell md:grid md:grid-cols-[55fr_45fr] md:gap-14 md:pt-8 lg:gap-20">
        <ProductGallery video={product.video} images={product.images} />
        <div className="px-5 pt-6 md:sticky md:top-[96px] md:self-start md:px-0 md:pt-0">
          {product.minAge && <p className="eyebrow">{product.minAge}+</p>}
          <h1 className="mt-2 font-serif text-[2.1rem] leading-[1.06] md:text-display-l">{product.fullName || product.name}</h1>
          <SelectedPrice className="mt-3 font-serif text-[1.9rem] md:text-[2.2rem]" />
          {product.subhead && <p className="mt-3 max-w-[46ch] text-[15px] leading-7 text-ink-soft">{product.subhead}</p>}
          <div id="paketi" className="mt-6 scroll-mt-24">
            <PackageSelector name="pkg-product" compact />
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto]">
            <AddToCartButton id="main-cta-mobile" className="h-14 text-base" />
            <AddToCartButton mode="checkout" className="hidden h-14 px-8 text-[15px] md:inline-flex" label="Купи сега" />
          </div>
          <Assurances shipping={store.settings.shipping} className="mt-6" />
        </div>
      </section>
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
