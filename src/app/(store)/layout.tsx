import { Header } from "@/components/shared/Header";
import { Footer } from "@/components/shared/Footer";
import { BottomNav } from "@/components/mobile/BottomNav";
import { BottomSheetCart } from "@/components/mobile/BottomSheetCart";
import { CartDrawer } from "@/components/desktop/CartDrawer";
import { StoreProvider } from "@/components/shared/StoreProvider";
import { PreviewBanner, PublicChromeHead, PublicChromeTail } from "@/components/shared/PublicChrome";
import { SubscribePopup } from "@/components/marketing/SubscribePopup";
import { CursorTrail } from "@/components/shared/CursorTrail";
import { JsonLd } from "@/components/shared/JsonLd";
import { getStore, toClientStore } from "@/lib/content/store";
import { organizationLd } from "@/lib/seo";
import { countByCategory, topLevel } from "@/lib/catalog/tree";

// Готови (статични) страници: обновяват се веднага при запис в админа и най-много на 5 минути
export const revalidate = 300;

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const store = await getStore();
  const v = store.settings.store.consentVersion;
  const counts = countByCategory(store.catalog, store.categories);
  return (
    <StoreProvider value={toClientStore(store)}>
      <PublicChromeHead version={v} />
      <JsonLd data={organizationLd(store.settings)} />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:bg-wine focus:px-4 focus:py-2 focus:text-snow">
        Към съдържанието
      </a>
      <PreviewBanner mode={store.settings.store.mode} fromDatabase={store.fromDatabase} />
      <CursorTrail />
      <Header />
      <main id="main">{children}</main>
      <div className="pb-[calc(58px+env(safe-area-inset-bottom))] md:pb-0">
        <Footer settings={store.settings} categories={topLevel(store.categories).filter((c) => (counts.get(c.id) ?? 0) > 0)} />
      </div>
      <BottomNav />
      <BottomSheetCart />
      <CartDrawer />
      <SubscribePopup version={v} />
      <PublicChromeTail version={v} />
    </StoreProvider>
  );
}
