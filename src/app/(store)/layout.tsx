import { Header } from "@/components/shared/Header";
import { Footer } from "@/components/shared/Footer";
import { BottomSheetCart } from "@/components/mobile/BottomSheetCart";
import { CartDrawer } from "@/components/desktop/CartDrawer";
import { StoreProvider } from "@/components/shared/StoreProvider";
import { PreviewBanner, PublicChromeHead, PublicChromeTail } from "@/components/shared/PublicChrome";
import { JsonLd } from "@/components/shared/JsonLd";
import { getStore, toClientStore } from "@/lib/content/store";
import { organizationLd } from "@/lib/seo";

// Магазинът чете от базата при всяка заявка: билдът не зависи от нея, а промените от админа се виждат веднага
export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const store = await getStore();
  const v = store.settings.store.consentVersion;
  return (
    <StoreProvider value={toClientStore(store)}>
      <PublicChromeHead version={v} />
      <JsonLd data={organizationLd(store.settings)} />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:bg-ink focus:px-4 focus:py-2 focus:text-cream">
        Към съдържанието
      </a>
      <PreviewBanner mode={store.settings.store.mode} fromDatabase={store.fromDatabase} />
      <Header />
      <main id="main">{children}</main>
      <Footer settings={store.settings} />
      <BottomSheetCart />
      <CartDrawer />
      <PublicChromeTail version={v} />
    </StoreProvider>
  );
}
