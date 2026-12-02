"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { AnalyticsIds } from "@/lib/analytics/config";
import { readConsent, setActiveConsent, setActiveIds, type ConsentState } from "@/lib/analytics/client";

// Google (GA4 + Ads) се зарежда директно с gtag.js, БЕЗ Tag Manager.
// Нищо незадължително не се зарежда преди валиден избор:
//  • GA4 — само при аналитично съгласие;  • Google Ads — само при рекламно;  • Meta Pixel — само при рекламно.
// Consent Mode по подразбиране „denied“ е зададен във <head> (consent-defaults.ts), който дефинира и gtag(),
// затова командите по-долу се подреждат в dataLayer и се изпълняват, когато gtag.js се зареди.
export function Analytics({ version, ids }: { version: string; ids: AnalyticsIds }) {
  const GA4_ID = ids.ga4;
  const ADS_ID = ids.ads;
  const PIXEL_ID = ids.pixel;
  const [consent, setConsent] = useState<ConsentState | null>(null);
  const pathname = usePathname();
  const done = useRef({ js: false, ga: false, ads: false });
  const lastPath = useRef<string | null>(null);
  const [gaReady, setGaReady] = useState(false);

  useEffect(() => {
    setActiveIds(ids);
  }, [ids]);
  useEffect(() => {
    const apply = (c: ConsentState | null) => {
      setConsent(c);
      setActiveConsent(c);
    };
    apply(readConsent(version));
    const on = (e: Event) => apply((e as CustomEvent<ConsentState>).detail);
    window.addEventListener("lz:consent", on);
    return () => window.removeEventListener("lz:consent", on);
  }, [version]);

  const ga = Boolean(GA4_ID && consent?.analytics);
  const ads = Boolean(ADS_ID && consent?.marketing);
  const pixel = Boolean(PIXEL_ID && consent?.marketing);
  // gtag.js се зарежда веднъж; допълнителните идентификатори се добавят с config
  const primary = ga ? GA4_ID : ads ? ADS_ID : "";

  useEffect(() => {
    if (!window.gtag) return;
    const s = done.current;
    if ((ga || ads) && !s.js) {
      window.gtag("js", new Date());
      s.js = true;
    }
    if (ga && !s.ga) {
      window.gtag("config", GA4_ID, { send_page_view: false }); // page_view се праща ръчно при всяка навигация
      s.ga = true;
      setGaReady(true);
    }
    if (ads && !s.ads) {
      window.gtag("config", ADS_ID, { allow_enhanced_conversions: true });
      s.ads = true;
    }
  }, [ga, ads]);

  // page_view за GA4 при първо зареждане и при всяка клиентска навигация (App Router не презарежда страницата)
  useEffect(() => {
    if (!gaReady || !window.gtag) return;
    const t = setTimeout(() => {
      window.gtag?.("event", "page_view", {
        send_to: GA4_ID,
        page_location: window.location.href,
        page_path: window.location.pathname,
        page_title: document.title,
      });
    }, 60); // заглавието се обновява след навигацията
    return () => clearTimeout(t);
  }, [gaReady, pathname]);

  // Meta Pixel: първият PageView е в init скрипта; следващите навигации се броят тук
  useEffect(() => {
    if (!pixel) return;
    if (lastPath.current !== null && lastPath.current !== pathname) window.fbq?.("track", "PageView");
    lastPath.current = pathname;
  }, [pixel, pathname]);

  return (
    <>
      {primary && <Script id="gtag-js" src={`https://www.googletagmanager.com/gtag/js?id=${primary}`} strategy="afterInteractive" />}
      {pixel && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('consent','grant');fbq('init','${PIXEL_ID}');fbq('track','PageView');`}
        </Script>
      )}
    </>
  );
}
