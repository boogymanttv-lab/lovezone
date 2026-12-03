import { FitImage } from "@/components/shared/FitImage";
import Image from "next/image";
import { PageIntro } from "@/components/shared/PageIntro";
import { JsonLd } from "@/components/shared/JsonLd";
import { getStore } from "@/lib/content/store";
import { formatMoney } from "@/lib/money";
import { breadcrumbLd, buildMeta } from "@/lib/seo";


export const generateMetadata = () =>
  buildMeta({
    title: "Доставка и плащане — Еконт и Спиди | LoveZone",
    description: "Доставка на LoveZone с Еконт и Спиди до офис, автомат или адрес. Наложен платеж или карта. Цени, срокове и неутрална опаковка.",
    path: "/dostavka-i-plashtane",
  });

export default async function DeliveryPage() {
  const { settings, content } = await getStore();
  const sh = settings.shipping;
  const carriers = (["econt", "speedy"] as const).filter((c) => sh.carriers[c].enabled);
  const names = { econt: "Еконт", speedy: "Спиди" };
  return (
    <>
      <JsonLd data={breadcrumbLd("Доставка и плащане", "/dostavka-i-plashtane")} />
      <PageIntro eyebrow="Доставка и плащане" title={<>Ясни цени и <span className="italic text-wine">неутрална опаковка</span></>} lead={`${sh.handlingText}. Доставката отнема ${sh.transitText}.`} />
      <div className="shell mt-8 grid gap-5 md:grid-cols-2">
        <section className="line-card px-5 py-5 md:px-7 md:py-6" aria-labelledby="ceni-h">
          <h2 id="ceni-h" className="text-[1.3rem] md:text-[1.5rem]">Цени за доставка</h2>
          <table className="mt-3 w-full border-collapse text-left text-sm">
            <thead><tr className="text-ink-mute"><th className="py-2 pr-3 font-medium">Куриер</th><th className="py-2 pr-3 font-medium">До офис / автомат</th><th className="py-2 font-medium">До адрес</th></tr></thead>
            <tbody>
              {carriers.map((c) => (
                <tr key={c} className="border-t border-cream-line"><td className="py-2.5 pr-3">{names[c]}</td><td className="py-2.5 pr-3">{formatMoney(sh.carriers[c].officeMinor)}</td><td className="py-2.5">{formatMoney(sh.carriers[c].addressMinor)}</td></tr>
              ))}
            </tbody>
          </table>
          {sh.freeOverMinor !== null && <p className="mt-3 text-sm text-ink-soft"><b className="text-ink">Безплатна доставка</b> над {formatMoney(sh.freeOverMinor)} (след отстъпки). Крайната сума се вижда в поръчката преди потвърждение.</p>}
        </section>

        <section className="line-card px-5 py-5 md:px-7 md:py-6" aria-labelledby="srok-h">
          <h2 id="srok-h" className="text-[1.3rem] md:text-[1.5rem]">Срокове</h2>
          <ul className="mt-3 space-y-2.5 text-[14px] leading-6 text-ink-soft">
            <li className="border-l border-gold pl-3">{sh.handlingText}.</li>
            <li className="border-l border-gold pl-3">Доставка: {sh.transitText} в страната.</li>
            <li className="border-l border-gold pl-3">Получавате номер на товарителница и следите пратката в <a href="/prosledi-porachka" className="link">Проследи поръчка</a>.</li>
          </ul>
        </section>

        <section className="line-card px-5 py-5 md:px-7 md:py-6" aria-labelledby="plashtane-h">
          <h2 id="plashtane-h" className="text-[1.3rem] md:text-[1.5rem]">Начини на плащане</h2>
          <div className="mt-3 space-y-3 text-[14px] leading-6 text-ink-soft">
            <p><b className="text-ink">Наложен платеж.</b> Плащате на куриера при получаване.{sh.codFeeMinor ? ` Такса: ${formatMoney(sh.codFeeMinor)}.` : ""}</p>
            <p><b className="text-ink">Банкова карта.</b> Плащането е на защитената страница на сертифициран оператор. Сайтът не получава и не съхранява данни за карти.</p>
          </div>
        </section>

        <section className="line-card overflow-hidden md:grid md:grid-cols-[2fr_3fr]" aria-labelledby="opakovka-h">
          <div className="relative aspect-[16/9] bg-cream-deep md:aspect-auto">
            <FitImage src={content.discreet.image} alt={content.discreet.alt} sizes="(min-width: 768px) 20vw, 100vw" />
          </div>
          <div className="p-5 md:p-6">
            <h2 id="opakovka-h" className="text-[1.3rem] md:text-[1.5rem]">Опаковка</h2>
            <ul className="mt-3 space-y-2 text-[14px] leading-6 text-ink-soft">{content.discreet.points.map((p) => <li key={p} className="border-l border-gold pl-3">{p}</li>)}</ul>
          </div>
        </section>
      </div>
    </>
  );
}
