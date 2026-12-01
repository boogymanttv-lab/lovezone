import { PageIntro } from "@/components/shared/PageIntro";
import { EditorialBenefits } from "@/components/desktop/EditorialBenefits";
import { BenefitSlides } from "@/components/mobile/BenefitSlides";
import { StickyBuyBar } from "@/components/mobile/StickyBuyBar";
import { InTheBox } from "@/components/shared/InTheBox";
import { DiscreetDelivery } from "@/components/shared/DiscreetDelivery";
import { FinalCta } from "@/components/shared/FinalCta";
import { JsonLd } from "@/components/shared/JsonLd";
import { ViewItem } from "@/components/shared/ViewItem";
import { getStore } from "@/lib/content/store";
import { breadcrumbLd, buildMeta } from "@/lib/seo";

export const revalidate = 300;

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
      <BenefitSlides benefits={content.benefits} />
      <EditorialBenefits benefits={content.benefits} />
      <InTheBox data={content.specs} />
      <DiscreetDelivery data={content.discreet} shipping={settings.shipping} />
      <FinalCta data={content.finalCta} image={product.images[4] ?? product.images[0]} />
      <StickyBuyBar />
    </>
  );
}
