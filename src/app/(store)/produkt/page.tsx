import { SplitHero } from "@/components/desktop/SplitHero";
import { TrustStrip } from "@/components/shared/TrustStrip";
import { ScrollTopBar } from "@/components/desktop/ScrollTopBar";
import { BenefitCards } from "@/components/shared/BenefitCards";
import { StickyBuyBar } from "@/components/mobile/StickyBuyBar";
import { BoxAndDelivery } from "@/components/shared/BoxAndDelivery";
import { FinalCta } from "@/components/shared/FinalCta";
import { JsonLd } from "@/components/shared/JsonLd";
import { ViewItem } from "@/components/shared/ViewItem";
import { getStore } from "@/lib/content/store";
import { breadcrumbLd, buildMeta } from "@/lib/seo";


export const generateMetadata = () =>
  buildMeta({
    title: "Какво включва LoveZone — настолна игра за двойки",
    description: "Какво има в кутията, за кого е подходяща LoveZone и защо двойките я избират за вечер само за двама. Пакети, цени и дискретна доставка с Еконт и Спиди.",
    path: "/produkt",
  });

export default async function ProductPage() {
  const store = await getStore();
  const { content, settings, product } = store;
  return (
    <>
      <JsonLd data={breadcrumbLd("Продукт", "/produkt")} />
      <ViewItem />
      <SplitHero store={store} />
      <TrustStrip items={content.trust} />
      <BenefitCards benefits={content.benefits} />
      <BoxAndDelivery specs={content.specs} discreet={content.discreet} shipping={settings.shipping} />
      <div className="teal-grad mt-4 pb-14 md:pb-20">
        <FinalCta data={content.finalCta} image={product.images[4] ?? product.images[0]} />
      </div>
      <StickyBuyBar />
      <ScrollTopBar />
    </>
  );
}
