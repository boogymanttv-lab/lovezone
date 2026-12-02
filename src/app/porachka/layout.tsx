import Link from "next/link";
import { Logo } from "@/components/shared/Logo";
import { StoreProvider } from "@/components/shared/StoreProvider";
import { PreviewBanner, PublicChromeHead, PublicChromeTail } from "@/components/shared/PublicChrome";
import { getStore, toClientStore } from "@/lib/content/store";

// Checkout без навигация — само лого и телефон за помощ.
export default async function CheckoutLayout({ children }: { children: React.ReactNode }) {
  const store = await getStore();
  const v = store.settings.store.consentVersion;
  const phone = store.settings.contact.phone;
  return (
    <StoreProvider value={toClientStore(store)}>
      <PublicChromeHead version={v} />
      <PreviewBanner mode={store.settings.store.mode} fromDatabase={store.fromDatabase} />
      <header className="border-b border-cream-line">
        <div className="shell flex h-header items-center justify-between md:h-header-lg">
          <Logo className="text-[26px] md:text-[30px]" scale={0.85} />
          {phone && (
            <a href={`tel:${phone.replace(/\s/g, "")}`} className="text-right text-[12px] leading-tight text-ink-soft md:text-sm">
              <span className="block text-ink-mute">Помощ с поръчката</span>
              <span className="font-medium text-ink">{phone}</span>
            </a>
          )}
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="shell flex flex-wrap gap-x-6 gap-y-2 py-10 text-xs text-ink-mute">
        <Link href="/obshti-usloviya" className="hover:text-ink">Общи условия</Link>
        <Link href="/poveritelnost" className="hover:text-ink">Поверителност</Link>
        <Link href="/vrashtane-i-zamyana" className="hover:text-ink">Връщане</Link>
        <Link href="/dostavka-i-plashtane" className="hover:text-ink">Доставка</Link>
      </footer>
      <PublicChromeTail version={v} />
    </StoreProvider>
  );
}
