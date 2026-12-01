import { PageIntro } from "@/components/shared/PageIntro";
import { Val } from "@/components/shared/Missing";
import { getStore } from "@/lib/content/store";
import { buildMeta } from "@/lib/seo";

export const revalidate = 300;

export const generateMetadata = () =>
  buildMeta({
    title: "Политика за поверителност | LoveZone",
    description: "Как LoveZone обработва личните данни на клиентите: цели, основания, получатели, срокове и права по GDPR.",
    path: "/poveritelnost",
  });

// ШАБЛОН — изисква преглед от юрист/специалист по защита на данните.
export default async function PrivacyPage() {
  const { settings } = await getStore();
  const c = settings.company;
  return (
    <>
      <PageIntro eyebrow="Правна информация" title="Политика за поверителност" lead="Събираме само данните, които са нужни, за да изпълним поръчката ви, и не ги продаваме." />
      <div className="shell mt-10">
        <div className="prose-lz">
          <h2>Администратор</h2>
          <p><Val v={c.legalName} label="фирма" />, ЕИК <Val v={c.eik} label="ЕИК" />, <Val v={c.address} label="адрес" />. Контакт: <Val v={settings.contact.email} label="имейл" />.</p>
          <h2>Какви данни обработваме и защо</h2>
          <table>
            <thead><tr><th>Данни</th><th>Цел</th><th>Основание</th><th>Срок</th></tr></thead>
            <tbody>
              <tr><td>Име, телефон, имейл, адрес/офис</td><td>Изпълнение и доставка на поръчката, връзка с вас</td><td>Договор (чл. 6(1)(б) GDPR)</td><td>[уточнява се]</td></tr>
              <tr><td>Данни за поръчката и плащането</td><td>Счетоводни и данъчни задължения</td><td>Законово задължение (чл. 6(1)(в))</td><td>Според счетоводното законодателство</td></tr>
              <tr><td>Съобщения от формите</td><td>Отговор на запитвания, връщания и рекламации</td><td>Договор / легитимен интерес</td><td>[уточнява се]</td></tr>
              <tr><td>Хеширани имейл/телефон, IP, браузър</td><td>Измерване на реклами (Google Ads, Meta Conversions API)</td><td>Съгласие (чл. 6(1)(а))</td><td>До оттегляне на съгласието</td></tr>
              <tr><td>Идентификатор на браузъра в Google Analytics и данни за покупката</td><td>Статистика; резервен запис на покупка от нашия сървър към Google Analytics</td><td>Съгласие (чл. 6(1)(а))</td><td>До оттегляне на съгласието</td></tr>
              <tr><td>Маркетингово съгласие</td><td>Изпращане на новини и оферти</td><td>Съгласие</td><td>До оттегляне</td></tr>
            </tbody>
          </table>
          <p>Хеширането на имейл или телефон не прави данните анонимни — затова ги изпращаме към рекламни платформи само при дадено съгласие.</p>
          <h2>Получатели</h2>
          <ul>
            <li>Куриери (Еконт, Спиди) — за доставката.</li>
            <li>Платежен оператор — за плащанията с карта.</li>
            <li>Доставчици на хостинг, база данни и имейл услуги (обработващи лични данни по договор).</li>
            <li>Google и Meta — само при дадено съгласие за бисквитки.</li>
          </ul>
          <h2>Вашите права</h2>
          <p>Достъп, коригиране, изтриване, ограничаване, преносимост, възражение и оттегляне на съгласие по всяко време — пишете ни на <Val v={settings.contact.email} label="имейл" />. Имате право на жалба до КЗЛД (cpdp.bg).</p>
          <p>Информация за бисквитките — в <a href="/politika-za-biskvitki">Политиката за бисквитки</a>.</p>
        </div>
      </div>
    </>
  );
}
