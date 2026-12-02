import Link from "next/link";
import type { Settings } from "@/lib/types";
import { Logo } from "./Logo";
import { SubscribeForm } from "@/components/marketing/SubscribeForm";
import { CookieSettingsLink } from "./CookieBanner";

const cols: { title: string; links: [string, string][] }[] = [
  { title: "Магазин", links: [["/", "LoveZone — играта"], ["/produkt", "Какво включва"], ["/kak-raboti", "Как се играе"], ["/otzivi", "Отзиви"], ["/blog", "Блог"], ["/prosledi-porachka", "Проследи поръчка"]] },
  { title: "Помощ", links: [["/dostavka-i-plashtane", "Доставка и плащане"], ["/faq", "Често задавани въпроси"], ["/vrashtane-i-zamyana", "Връщане и замяна"], ["/kontakti", "Контакти"]] },
  { title: "Правна информация", links: [["/obshti-usloviya", "Общи условия"], ["/poveritelnost", "Поверителност"], ["/politika-za-biskvitki", "Политика за бисквитки"]] },
];

export function Footer({ settings }: { settings: Settings }) {
  const { company: c, contact } = settings;
  const social = Object.entries(contact.social).filter(([, v]) => v) as [string, string][];
  const names: Record<string, string> = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok" };
  return (
    <footer className="mt-24 border-t border-cream-line bg-cream-deep pb-28 pt-16 md:pb-12">
      <div className="shell">
        <div className="neon-card mb-14 grid gap-6 rounded-[24px] p-6 md:grid-cols-[1fr_1.1fr] md:items-center md:p-10">
          <div>
            <h2 className="font-serif text-2xl leading-tight md:text-3xl">Идеи за вашата вечер — всяка седмица</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">Един въпрос или идея на седмица и личен код за −10% от първата поръчка.</p>
          </div>
          <SubscribeForm source="footer" compact />
        </div>
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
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
              <h2 className="eyebrow mb-5 font-sans">{col.title}</h2>
              <ul className="space-y-3 text-sm text-ink-soft">
                {col.links.map(([href, label]) => (
                  <li key={href}><Link href={href} className="hover:text-ink">{label}</Link></li>
                ))}
                {col.title === "Правна информация" && <li><CookieSettingsLink /></li>}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col gap-4 border-t border-cream-line pt-6 text-xs text-ink-mute md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {[c.legalName, c.eik && `ЕИК ${c.eik}`, c.address].filter(Boolean).join(" · ") || "LoveZone"}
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
