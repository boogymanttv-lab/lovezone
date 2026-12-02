import Link from "next/link";
import { PageIntro } from "@/components/shared/PageIntro";
import { HowItWorks } from "@/components/shared/HowItWorks";
import { StickyBuyBar } from "@/components/mobile/StickyBuyBar";
import { FinalCta } from "@/components/shared/FinalCta";
import { JsonLd } from "@/components/shared/JsonLd";
import { getStore } from "@/lib/content/store";
import { breadcrumbLd, buildMeta } from "@/lib/seo";


export const generateMetadata = () =>
  buildMeta({
    title: "Как се играе LoveZone — стъпка по стъпка",
    description: "Правилата на LoveZone накратко: как започвате, как протича вечерта и какво ви трябва. Игра с въпроси и малки предизвикателства само за двама, без подготовка.",
    path: "/kak-raboti",
  });

export default async function HowPage() {
  const { content, product } = await getStore();
  return (
    <>
      <JsonLd data={breadcrumbLd("Как се играе", "/kak-raboti")} />
      <PageIntro
        eyebrow="Правила"
        title={<>Как се играе <span className="italic text-wine">LoveZone</span></>}
        lead="От отварянето на кутията до първата ви вечер — накратко и без сложни правила."
      />
      <HowItWorks data={content.howItWorks} />
      <p className="shell mt-6 text-sm text-ink-soft">
        Имате още въпроси? Вижте <Link href="/faq" className="link">често задаваните въпроси</Link> или ни <Link href="/kontakti" className="link">пишете</Link>.
      </p>
      <FinalCta data={content.finalCta} image={product.images[4] ?? product.images[0]} />
      <StickyBuyBar />
    </>
  );
}
