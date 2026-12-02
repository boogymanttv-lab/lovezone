import { PageIntro } from "@/components/shared/PageIntro";
import { Faq } from "@/components/shared/Faq";
import { JsonLd } from "@/components/shared/JsonLd";
import { getStore } from "@/lib/content/store";
import { breadcrumbLd, buildMeta, faqLd } from "@/lib/seo";


export const generateMetadata = () =>
  buildMeta({
    title: "Често задавани въпроси за играта и доставката | LoveZone",
    description: "Отговори на най-честите въпроси за играта LoveZone: какво има в кутията, как се играе, доставка, дискретна опаковка, плащане и връщане.",
    path: "/faq",
  });

export default async function FaqPage() {
  const { content } = await getStore();
  return (
    <>
      <JsonLd data={breadcrumbLd("Често задавани въпроси", "/faq")} />
      <JsonLd data={faqLd(content.faq)} />
      <PageIntro eyebrow="Въпроси" title={<>Често задавани <span className="italic text-wine">въпроси</span></>} />
      <Faq items={content.faq} id="faq-list" title="Всичко, което питате" />
    </>
  );
}
