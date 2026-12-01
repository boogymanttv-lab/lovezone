import "server-only";
import { sql } from "@/lib/db/client";
import { getStore } from "@/lib/content/store";
import { cardProvider } from "@/lib/payments";
import { couriers } from "@/lib/shipping";
import { emailConfigured } from "@/lib/email/send";
import { capiConfigured } from "@/lib/analytics/capi";
import { ADS_ID, ADS_PURCHASE_LABEL, GA4_ID } from "@/lib/analytics/config";

export type CheckItem = { label: string; ok: boolean; blocking: boolean; href: string; hint?: string };

// Контролен списък преди пускане (секция 23 от заданието). „Блокиращите“ не позволяват режим live.
export async function launchChecklist(): Promise<CheckItem[]> {
  const s = await getStore();
  const { company: c, contact: ct, shipping: sh, store } = s.settings;
  const db = sql();
  const [{ n: offices }] = await db`select count(*)::int as n from courier_offices`;
  const [{ n: admins2fa }] = await db`select count(*)::int as n from admin_users where active and role = 'owner' and totp_enabled`;
  const placeholderImages = s.product.images.some((i) => /gallery-\d\.jpg$/.test(i.src)) && process.env.LZ_REAL_IMAGES !== "1";
  const specsMissing = s.content.specs.rows.some(([, v]) => /\[ПОПЪЛНЕТЕ/.test(v));
  return [
    { label: "Фирмени данни (фирма, ЕИК, адрес)", ok: Boolean(c.legalName && c.eik && c.address), blocking: true, href: "/admin/settings" },
    { label: "Контакти (телефон и имейл)", ok: Boolean(ct.phone && ct.email), blocking: true, href: "/admin/settings" },
    { label: "Продуктовите текстове са потвърдени от търговеца", ok: s.product.contentConfirmed && !specsMissing, blocking: true, href: "/admin/products", hint: specsMissing ? "Има незапълнени редове в „В кутията“" : undefined },
    { label: "Реални продуктови снимки", ok: !placeholderImages, blocking: true, href: "/admin/products", hint: "Заменете временните gallery-*.jpg (или задайте LZ_REAL_IMAGES=1, ако сте ги презаписали със същите имена)" },
    { label: "Цени и срокове за доставка са потвърдени", ok: sh.confirmed, blocking: true, href: "/admin/settings" },
    { label: "Правните текстове са прегледани от юрист", ok: store.legalReviewed, blocking: true, href: "/admin/settings" },
    { label: "Имейли (Resend) са настроени", ok: emailConfigured(), blocking: true, href: "/admin/integrations" },
    { label: "Имейл за известия към администратора", ok: Boolean(process.env.ADMIN_NOTIFICATION_EMAIL), blocking: false, href: "/admin/integrations" },
    { label: "Плащане с карта (платежен оператор)", ok: Boolean(cardProvider()), blocking: false, href: "/admin/integrations" },
    { label: "Офиси на куриерите са синхронизирани", ok: offices > 0, blocking: false, href: "/admin/integrations", hint: "Без тях клиентът въвежда офиса ръчно" },
    { label: "API на Еконт или Спиди (товарителници)", ok: couriers.econt.configured() || couriers.speedy.configured(), blocking: false, href: "/admin/integrations" },
    { label: "Данни на подателя за товарителници", ok: Boolean(sh.sender.name && sh.sender.phone), blocking: false, href: "/admin/settings" },
    { label: "Google Analytics 4", ok: Boolean(GA4_ID), blocking: false, href: "/admin/integrations" },
    { label: "Google Ads конверсия „Покупка“", ok: Boolean(ADS_ID && ADS_PURCHASE_LABEL), blocking: false, href: "/admin/integrations" },
    { label: "Google Search Console е потвърден (meta таг)", ok: Boolean(process.env.GOOGLE_SITE_VERIFICATION), blocking: false, href: "/admin/integrations", hint: "Без него не следите индексирането на блога" },
    { label: "Meta Pixel + Conversions API", ok: capiConfigured(), blocking: false, href: "/admin/integrations" },
    { label: "Двуфакторна защита за собственика", ok: admins2fa > 0, blocking: false, href: "/admin/account" },
    { label: "APP_SECRET (≥ 32 символа)", ok: (process.env.APP_SECRET ?? "").length >= 32, blocking: true, href: "/admin/integrations" },
  ];
}
