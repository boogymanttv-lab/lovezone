import { PageIntro } from "@/components/shared/PageIntro";
import { Reviews } from "@/components/shared/Reviews";
import { StickyBuyBar } from "@/components/mobile/StickyBuyBar";
import { FinalCta } from "@/components/shared/FinalCta";
import { JsonLd } from "@/components/shared/JsonLd";
import { getStore } from "@/lib/content/store";
import { breadcrumbLd, buildMeta } from "@/lib/seo";


// Докато няма реални отзиви, страницата е с малко съдържание — не я пускаме в Google
export async function generateMetadata() {
  const { reviews } = await getStore();
  return buildMeta({
    title: "Отзиви за LoveZone от реални двойки",
    description: "Какво казват двойките, които вече са играли LoveZone. Само реални отзиви от клиенти, публикувани с тяхно разрешение, без измислени оценки.",
    path: "/otzivi",
    noindex: reviews.length === 0,
  });
}

export default async function ReviewsPage() {
  const { content, settings, product, reviews } = await getStore();
  return (
    <>
      <JsonLd data={breadcrumbLd("Отзиви", "/otzivi")} />
      <PageIntro eyebrow="Отзиви" title={<>Мнения на <span className="italic text-wine">двойките</span></>} lead="Само реални отзиви от клиенти, публикувани с тяхно разрешение." />
      <Reviews reviews={reviews} email={settings.contact.email} standalone />
      <FinalCta data={content.finalCta} image={product.images[4] ?? product.images[0]} />
      <StickyBuyBar />
    </>
  );
}
