import { PageIntro } from "@/components/shared/PageIntro";
import { CookieSettingsLink } from "@/components/shared/CookieBanner";
import { getStore } from "@/lib/content/store";
import { buildMeta } from "@/lib/seo";

export const revalidate = 300;

export const generateMetadata = () =>
  buildMeta({
    title: "Политика за бисквитки | LoveZone",
    description: "Какви бисквитки и подобни технологии използва LoveZone, кои доставчици, за колко време и как да промените избора си.",
    path: "/politika-za-biskvitki",
  });

export default async function CookiesPage() {
  const { settings } = await getStore();
  return (
    <>
      <PageIntro eyebrow="Правна информация" title="Политика за бисквитки" lead={`Версия ${settings.store.consentVersion}`} />
      <div className="shell mt-10">
        <div className="prose-lz">
          <p>Незадължителните бисквитки се активират само след вашия избор. Можете да промените или оттеглите съгласието си по всяко време: <CookieSettingsLink className="link" />.</p>
          <h2>Категории</h2>
          <table>
            <thead><tr><th>Категория</th><th>Технология / доставчик</th><th>Цел</th><th>Срок</th></tr></thead>
            <tbody>
              <tr><td>Необходими</td><td>localStorage: lz-cart-v2, lz-consent; sessionStorage: lz-attr</td><td>Количка, запомняне на избора за бисквитки, източник на посещението (изпраща се само при съгласие)</td><td>До изтриване от браузъра / до края на сесията</td></tr>
              <tr><td>Аналитични</td><td>Google Analytics 4, Google LLC (_ga, _ga_*)</td><td>Статистика за посещенията и покупките. При покупка може да се изпрати и резервен запис от нашия сървър (само с вашето съгласие).</td><td>До 2 години</td></tr>
              <tr><td>Рекламни</td><td>Google Ads (_gcl_*), Meta Pixel и Conversions API (_fbp, _fbc)</td><td>Измерване на рекламни кампании. При покупка към Google и Meta се изпращат хеширани данни за съпоставяне (имейл, телефон, име, град) — само с рекламно съгласие.</td><td>До 90 дни / според доставчика</td></tr>
            </tbody>
          </table>
          <h2>Google Consent Mode</h2>
          <p>Предаваме избора ви към таговете на Google чрез параметрите analytics_storage, ad_storage, ad_user_data и ad_personalization. По подразбиране всички са „отказани“.</p>
          <h2>Запис на съгласието</h2>
          <p>Пазим анонимен идентификатор, версията на тази политика, времето и избраните категории — за да можем да докажем съгласието, без да свързваме записа с име или имейл.</p>
        </div>
      </div>
    </>
  );
}
