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
      <div className="shell mt-12 md:grid md:grid-cols-12 md:gap-10">
        <div className="prose-lz md:col-span-7">
          <h2>Цени за доставка</h2>
          <table>
            <thead><tr><th>Куриер</th><th>До офис / автомат</th><th>До адрес</th></tr></thead>
            <tbody>
              {carriers.map((c) => (
                <tr key={c}><td>{names[c]}</td><td>{formatMoney(sh.carriers[c].officeMinor)}</td><td>{formatMoney(sh.carriers[c].addressMinor)}</td></tr>
              ))}
            </tbody>
          </table>
          {sh.freeOverMinor !== null && <p><b>Безплатна доставка</b> за поръчки над {formatMoney(sh.freeOverMinor)} (след приложени отстъпки).</p>}
          <p>Крайната сума с доставката се вижда в поръчката преди потвърждение.</p>

          <h2>Срокове</h2>
          <ul>
            <li>{sh.handlingText}.</li>
            <li>Доставка: {sh.transitText} в страната.</li>
            <li>Ще получите номер на товарителница и можете да следите пратката в <a href="/prosledi-porachka">Проследи поръчка</a>.</li>
          </ul>

          <h2>Начини на плащане</h2>
          <h3>Наложен платеж</h3>
          <p>Плащате на куриера при получаване.{sh.codFeeMinor ? ` Такса за наложен платеж: ${formatMoney(sh.codFeeMinor)}.` : ""}</p>
          <h3>Банкова карта</h3>
          <p>Плащането се обработва от сертифициран платежен оператор на неговата защитена страница. Сайтът не получава и не съхранява данни за карти.</p>

          <h2>Опаковка</h2>
          <ul>{content.discreet.points.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
        <aside className="mt-12 md:col-span-4 md:col-start-9 md:mt-16">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-cream-deep">
            <FitImage src={content.discreet.image} alt={content.discreet.alt} sizes="(min-width: 768px) 30vw, 100vw" />
          </div>
        </aside>
      </div>
    </>
  );
}
