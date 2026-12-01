import { PageIntro } from "@/components/shared/PageIntro";
import { ContactForm } from "@/components/shared/ContactForm";
import { JsonLd } from "@/components/shared/JsonLd";
import { Val } from "@/components/shared/Missing";
import { getStore } from "@/lib/content/store";
import { breadcrumbLd, buildMeta } from "@/lib/seo";

export const revalidate = 300;

export const generateMetadata = () =>
  buildMeta({
    title: "Връщане и замяна — право на отказ 14 дни | LoveZone",
    description: "Право на отказ от договора в 14-дневен срок, стандартен формуляр, рекламации и онлайн заявка за връщане на LoveZone.",
    path: "/vrashtane-i-zamyana",
  });

// ШАБЛОН — изисква преглед от юрист (флаг „Правните текстове са прегледани“ в админ → Настройки)
export default async function ReturnsPage() {
  const { settings } = await getStore();
  const c = settings.company;
  return (
    <>
      <JsonLd data={breadcrumbLd("Връщане и замяна", "/vrashtane-i-zamyana")} />
      <PageIntro eyebrow="Връщане и замяна" title={<>14 дни да <span className="italic text-wine">размислите</span></>} lead="Като потребител имате право да се откажете от договора от разстояние в 14-дневен срок, без да посочвате причина." />
      <div className="shell mt-12 md:grid md:grid-cols-12 md:gap-10">
        <div className="prose-lz md:col-span-6">
          <h2>Как да упражните правото си на отказ</h2>
          <ul>
            <li>Уведомете ни в срок от 14 дни от деня, в който вие (или посочено от вас лице) сте получили стоката — чрез формата на тази страница, по имейл (<Val v={settings.contact.email} label="имейл" />) или с формуляра по-долу.</li>
            <li>Върнете стоката без неоснователно забавяне и не по-късно от 14 дни след уведомлението.</li>
            <li>Ще възстановим всички получени суми, включително стандартната доставка до вас, не по-късно от 14 дни след уведомлението. Можем да задържим възстановяването, докато получим стоката или доказателство, че е изпратена.</li>
            <li>Преките разходи за връщане са за ваша сметка, освен ако стоката е несъответстваща или грешно изпратена.</li>
          </ul>
          <h2>Състояние на стоката</h2>
          <p>Отговаряте само за намаляването на стойността на стоката в резултат на боравене, различно от необходимото за установяване на естеството, характеристиките и функционирането ѝ.</p>
          <h2>Изключения</h2>
          <p>Изключенията от правото на отказ по чл. 57 от Закона за защита на потребителите се прилагат само при наличие на конкретните законови предпоставки. [Юристът следва да потвърди дали и кои изключения се отнасят до конкретния продукт и съдържанието на всеки пакет.]</p>
          <h2>Несъответствие и рекламации</h2>
          <p>Независимо от правото на отказ, имате законови права при несъответствие на стоката с договора (законова гаранция). Рекламации се подават чрез формата или по имейл; ще отговорим в законовия срок.</p>
          <h2>Стандартен формуляр за отказ</h2>
          <p className="rounded-soft border border-cream-line bg-white p-4 text-[14px]">
            До <Val v={c.legalName} label="фирма" />, <Val v={c.address} label="адрес" />, <Val v={settings.contact.email} label="имейл" />:<br />
            С настоящото уведомявам, че се отказвам от сключения от мен договор за покупка на следните стоки: … / Поръчано на … / Получено на … / Номер на поръчка … / Име на потребителя … / Адрес на потребителя … / Подпис (само при хартиен формуляр) … / Дата …
          </p>
        </div>
        <div className="mt-12 md:col-span-5 md:col-start-8 md:mt-16">
          <div className="bg-cream-deep p-6 md:p-8">
            <h2 className="font-serif text-2xl">Онлайн заявка</h2>
            <p className="mb-6 mt-2 text-sm text-ink-soft">За отказ, замяна или рекламация.</p>
            <ContactForm type="return" />
          </div>
        </div>
      </div>
    </>
  );
}
