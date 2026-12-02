import { PageIntro } from "@/components/shared/PageIntro";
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
    description: "Какво има в кутията, за кого е подходяща LoveZone и защо двойките я избират за вечер само за двама. Дискретна доставка.",
    path: "/produkt",
  });

export default async function ProductPage() {
  const store = await getStore();
  const { content, settings, product } = store;
  return (
    <>
      <JsonLd data={breadcrumbLd("Продукт", "/produkt")} />
      <ViewItem />
      <PageIntro
        eyebrow="Продуктът"
        title={<>Какво включва <span className="italic text-wine">LoveZone</span></>}
        lead={product.subhead}
      />
      <BenefitCards benefits={content.benefits} />
      <BoxAndDelivery specs={content.specs} discreet={content.discreet} shipping={settings.shipping} />
      <FinalCta data={content.finalCta} image={product.images[4] ?? product.images[0]} />
      <StickyBuyBar />
    </>
  );
}
