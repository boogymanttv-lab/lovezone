import Link from "next/link";
import type { Settings } from "@/lib/types";
import { Logo } from "./Logo";
import { OpenSubscribe } from "@/components/marketing/SubscribePopup";
import { CookieSettingsLink } from "./CookieBanner";

const cols: { title: string; links: [string, string][] }[] = [
  { title: "Продукти", links: [["/magazin", "Всички продукти"], ["/", "LoveZone — играта"], ["/produkt", "Какво включва"], ["/kak-raboti", "Как се играе"], ["/otzivi", "Отзиви"], ["/blog", "Блог"], ["/prosledi-porachka", "Проследи поръчка"]] },
  { title: "Помощ", links: [["/dostavka-i-plashtane", "Доставка и плащане"], ["/faq", "Често задавани въпроси"], ["/vrashtane-i-zamyana", "Връщане и замяна"], ["/kontakti", "Контакти"]] },
  { title: "Правна информация", links: [["/obshti-usloviya", "Общи условия"], ["/poveritelnost", "Поверителност"], ["/politika-za-biskvitki", "Политика за бисквитки"]] },
];

export function Footer({ settings, categories = [] }: { settings: Settings; categories?: { slug: string; name: string }[] }) {
  const { contact } = settings;
  const social = Object.entries(contact.social).filter(([, v]) => v) as [string, string][];
  const names: Record<string, string> = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok" };
  return (
    <footer className="mt-10 border-t border-cream-line bg-cream-deep pb-28 pt-8 md:mt-14 md:pb-8 md:pt-10">
      <div className="shell">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-12">
          <div className="col-span-2 md:col-span-1">
            <Logo className="text-[34px]" scale={1.1} />
            <p className="mt-4 max-w-xs text-sm leading-6 text-ink-soft">Настолна игра за двойки. Изпращаме в неутрална опаковка.</p>
            <div className="mt-6 space-y-1 text-sm">
              {contact.phone && <a className="block hover:text-wine" href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a>}
              {contact.email && <a className="block hover:text-wine" href={`mailto:${contact.email}`}>{contact.email}</a>}
              {contact.workingHours && <span className="block text-ink-mute">{contact.workingHours}</span>}
            </div>
          </div>
          {cols.map((col) => (
            <div key={col.title}>
              <h2 className="eyebrow mb-3 font-sans md:mb-5">{col.title}</h2>
              <ul className="space-y-2 text-sm text-ink-soft md:space-y-3">
                {col.links.map(([href, label]) => (
                  <li key={href}><Link href={href} className="hover:text-ink">{label}</Link></li>
                ))}
                {col.title === "Правна информация" && <li><CookieSettingsLink /></li>}
                {col.title === "Продукти" && categories.map((c) => <li key={c.slug}><Link href={`/kategoria/${c.slug}`} className="hover:text-ink">{c.name}</Link></li>)}
                {col.title === "Продукти" && <li><Link href="/akaunt" className="hover:text-ink">Моят акаунт</Link></li>}
                {col.title === "Продукти" && <li><OpenSubscribe /></li>}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-col gap-3 border-t border-cream-line md:mt-12 pt-6 text-xs text-ink-mute md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.footer.copyright || "LoveZone"}
            {settings.footer.creditName && (
              <>
                {" · created by: "}
                {settings.footer.creditUrl ? <a href={settings.footer.creditUrl} rel="noopener" target="_blank" className="underline hover:text-ink">{settings.footer.creditName}</a> : settings.footer.creditName}
              </>
            )}
          </p>
          <div className="flex gap-5">
            {social.map(([k, v]) => (
              <a key={k} href={v} rel="noopener" target="_blank" className="hover:text-ink">{names[k]}</a>
            ))}
            <a href="https://kzp.bg" rel="noopener" target="_blank" className="hover:text-ink">КЗП</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
