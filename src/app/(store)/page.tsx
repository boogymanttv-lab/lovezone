import { SplitHero } from "@/components/desktop/SplitHero";
import { ScrollTopBar } from "@/components/desktop/ScrollTopBar";
import { StickyBuyBar } from "@/components/mobile/StickyBuyBar";
import { HeroLines } from "@/components/shared/HeroLines";
import { TrustStrip } from "@/components/shared/TrustStrip";
import { HomeShop } from "@/components/shared/HomeShop";
import { HomeExplore, LatestPosts } from "@/components/shared/HomeExplore";
import { FinalCta } from "@/components/shared/FinalCta";
import { JsonLd } from "@/components/shared/JsonLd";
import { ViewItem } from "@/components/shared/ViewItem";
import { listPublished } from "@/lib/blog/repo";
import { getStore } from "@/lib/content/store";
import { buildMeta, productLd } from "@/lib/seo";


export async function generateMetadata() {
  const { product } = await getStore();
  return buildMeta({
    title: product.seoTitle || `${product.fullName}`,
    description: product.seoDescription || product.subhead.slice(0, 155),
    path: "/",
  });
}

// Началната страница е кратка и продажбена: продукт + покупка. Подробностите са на отделни страници.
export default async function HomePage() {
  const store = await getStore();
  const { content, product } = store;
  const posts = await listPublished(3);
  return (
    <>
      <JsonLd data={productLd(store)} />
      <ViewItem />
      <div className="relative">
        <HeroLines />
        <SplitHero store={store} />
      </div>
      <TrustStrip items={content.trust} />
      <HomeExplore />
      <HomeShop store={store} />
      <LatestPosts posts={posts} />
      <FinalCta data={content.finalCta} image={product.images[4] ?? product.images[0]} />
      <StickyBuyBar />
      <ScrollTopBar />
    </>
  );
}
