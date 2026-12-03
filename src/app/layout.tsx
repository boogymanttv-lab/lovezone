import type { Metadata, Viewport } from "next";
import "./globals.css";
import { siteUrl } from "@/lib/seo/site-url";
import { getStore } from "@/lib/content/store";
import { ensureKeys } from "@/lib/integrations/keys";

const real = (v?: string) => Boolean(v) && v !== "verified-other";

export async function generateMetadata(): Promise<Metadata> {
  await ensureKeys();
  let icon = "/images/logo.png";
  try {
    icon = (await getStore()).settings.brand.faviconUrl || icon;
  } catch {}
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: "LoveZone — настолна игра за двойки", template: "%s | LoveZone" },
    applicationName: "LoveZone",
    icons: { icon, apple: icon },
    formatDetection: { telephone: false },
    // Потвърждение на собственост над сайта (Google Search Console, Bing Webmaster, Meta Business) — само ако са зададени
    // Стойност „verified-other“ = потвърдено по друг начин (DNS, импорт) — отбелязва се като готово, но етикет не се излъчва
    verification: {
      ...(real(process.env.GOOGLE_SITE_VERIFICATION) ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
      other: {
        ...(real(process.env.BING_SITE_VERIFICATION) ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION! } : {}),
        ...(real(process.env.META_DOMAIN_VERIFICATION) ? { "facebook-domain-verification": process.env.META_DOMAIN_VERIFICATION! } : {}),
      },
    },
  };
}

export const viewport: Viewport = { themeColor: "#0A0409", width: "device-width", initialScale: 1, viewportFit: "cover" };

const EXT_NOISE = `(function(){var r=/(chrome|moz|safari-web)-extension:\\/\\//;function x(e){try{return r.test(String((e&&(e.stack||e.message))||e))}catch(_){return false}}addEventListener("unhandledrejection",function(e){if(x(e.reason))e.preventDefault()});addEventListener("error",function(e){if(r.test(e.filename||"")||x(e.error))e.preventDefault()},true)})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bg" data-scroll-behavior="smooth">
      <head>
        <link rel="preload" href="/fonts/montserrat-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/montserrat-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
        {/* Разширения на браузъра (блокери, VPN, пазаруване…) понякога гърмят вътре в страницата и пълнят конзолата.
            Заглушаваме САМО грешки, чийто код идва от разширение — грешките на самия сайт остават видими. */}
        <script dangerouslySetInnerHTML={{ __html: EXT_NOISE }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
