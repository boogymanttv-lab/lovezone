"use client";
// GA4 + Google Ads (директно през gtag.js, без GTM) и Meta Pixel. Без лични данни в събитията.
// gtag.js и Pixel се зареждат САМО след съгласие (вж. components/shared/Analytics.tsx).
// Единствено при покупка и рекламно съгласие се подават данни за Enhanced Conversions (хешират се от gtag.js).
import type { AnalyticsIds } from "./config";
import type { Offer } from "@/lib/types";

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export type ConsentState = { analytics: boolean; marketing: boolean; version: string; id: string; at: string };
export const CONSENT_KEY = "lz-consent";

// Валидното (за текущата версия) съгласие се задава от <Analytics />; събитията се пращат само ако е дадено
let active: ConsentState | null = null;
let ids: AnalyticsIds = { ga4: "", ads: "", adsLabel: "", pixel: "" };
// Идентификаторите идват от сървъра (въвеждат се от админ панела) — вж. components/shared/Analytics.tsx
export const setActiveIds = (v: AnalyticsIds) => {
  ids = v;
};

export const setActiveConsent = (c: ConsentState | null) => {
  active = c;
};

export function readConsent(currentVersion?: string): ConsentState | null {
  try {
    const c = JSON.parse(localStorage.getItem(CONSENT_KEY) || "null") as ConsentState | null;
    if (!c || (currentVersion && c.version !== currentVersion)) return null;
    return c;
  } catch {
    return null;
  }
}

export function saveConsent(analytics: boolean, marketing: boolean, version: string) {
  const prev = readConsent();
  const c: ConsentState = { analytics, marketing, version, id: prev?.id ?? crypto.randomUUID(), at: new Date().toISOString() };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(c));
  } catch {}
  window.gtag?.("consent", "update", {
    analytics_storage: analytics ? "granted" : "denied",
    ad_storage: marketing ? "granted" : "denied",
    ad_user_data: marketing ? "granted" : "denied",
    ad_personalization: marketing ? "granted" : "denied",
  });
  if (!marketing) window.fbq?.("consent", "revoke");
  window.dispatchEvent(new CustomEvent("lz:consent", { detail: c }));
  void fetch("/api/consent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ consentId: c.id, version, analytics, marketing }),
    keepalive: true,
  }).catch(() => {});
  return c;
}

const eur = (minor: number) => Math.round(minor) / 100;

const item = (o: Pick<Offer, "sku" | "title" | "priceMinor">, qty = 1, productName = "LoveZone") => ({
  item_id: o.sku,
  item_name: productName,
  item_variant: o.title,
  item_brand: "LoveZone",
  price: eur(o.priceMinor),
  quantity: qty,
});

// GA4 събитие — само с аналитично съгласие и само към GA4 (не към Google Ads)
function push(event: string, params: Record<string, unknown>) {
  if (typeof window === "undefined" || !ids.ga4 || !active?.analytics || !window.gtag) return;
  window.gtag("event", event, { ...params, send_to: ids.ga4 });
}

function pixel(event: string, data: Record<string, unknown>, eventId?: string) {
  if (typeof window === "undefined" || !window.fbq || !active?.marketing) return;
  window.fbq("track", event, data, eventId ? { eventID: eventId } : undefined);
}

type Line = { offer: Offer; qty: number };

// Google Ads конверсия „Покупка“ — само с рекламно съгласие. Enhanced Conversions: gtag.js хешира данните (SHA-256) преди изпращане.
function adsConversion(p: { transactionId: string; valueMinor: number; customer?: { email?: string | null; phone?: string | null; firstName?: string; lastName?: string; city?: string } }) {
  if (typeof window === "undefined" || !window.gtag || !ids.ads || !ids.adsLabel || !active?.marketing) return;
  const c = p.customer;
  if (c) {
    const phone = c.phone ? `+${c.phone.replace(/\D/g, "")}` : undefined;
    const user: Record<string, unknown> = {};
    if (c.email) user.email = c.email;
    if (phone && phone.length > 6) user.phone_number = phone;
    const address: Record<string, string> = { country: "BG" };
    if (c.firstName) address.first_name = c.firstName;
    if (c.lastName) address.last_name = c.lastName;
    if (c.city) address.city = c.city;
    user.address = address;
    window.gtag("set", "user_data", user);
  }
  window.gtag("event", "conversion", {
    send_to: `${ids.ads}/${ids.adsLabel}`,
    value: eur(p.valueMinor),
    currency: "EUR",
    transaction_id: p.transactionId,
  });
}

export const track = {
  viewItem(o: Offer) {
    push("view_item", { currency: "EUR", value: eur(o.priceMinor), items: [item(o)] });
    pixel("ViewContent", { content_ids: [o.sku], content_type: "product", value: eur(o.priceMinor), currency: "EUR" });
  },
  selectItem(o: Offer) {
    push("select_item", { item_list_id: "packages", item_list_name: "Пакети", items: [item(o)] });
  },
  addToCart(o: Offer, qty = 1) {
    push("add_to_cart", { currency: "EUR", value: eur(o.priceMinor * qty), items: [item(o, qty)] });
    pixel("AddToCart", { content_ids: [o.sku], content_type: "product", value: eur(o.priceMinor * qty), currency: "EUR" });
  },
  beginCheckout(lines: Line[], valueMinor: number) {
    push("begin_checkout", { currency: "EUR", value: eur(valueMinor), items: lines.map((l) => item(l.offer, l.qty)) });
    pixel("InitiateCheckout", { value: eur(valueMinor), currency: "EUR", num_items: lines.reduce((n, l) => n + l.qty, 0) });
  },
  addShippingInfo(lines: Line[], valueMinor: number, tier: string) {
    push("add_shipping_info", { currency: "EUR", value: eur(valueMinor), shipping_tier: tier, items: lines.map((l) => item(l.offer, l.qty)) });
  },
  addPaymentInfo(lines: Line[], valueMinor: number, type: string) {
    push("add_payment_info", { currency: "EUR", value: eur(valueMinor), payment_type: type, items: lines.map((l) => item(l.offer, l.qty)) });
    pixel("AddPaymentInfo", { value: eur(valueMinor), currency: "EUR" });
  },
  // Извиква се само когато сървърният ledger разреши (еднократно за поръчка)
  purchase(p: {
    transactionId: string;
    valueMinor: number;
    shippingMinor: number;
    coupon: string | null;
    items: { sku: string; title: string; quantity: number; priceMinor: number }[];
    customer?: { email?: string | null; phone?: string | null; firstName?: string; lastName?: string; city?: string };
  }) {
    push("purchase", {
      transaction_id: p.transactionId,
      currency: "EUR",
      value: eur(p.valueMinor),
      shipping: eur(p.shippingMinor),
      coupon: p.coupon ?? undefined,
      items: p.items.map((i) => ({ item_id: i.sku, item_name: "LoveZone", item_variant: i.title, item_brand: "LoveZone", price: eur(i.priceMinor), quantity: i.quantity })),
    });
    pixel("Purchase", { value: eur(p.valueMinor), currency: "EUR", content_ids: p.items.map((i) => i.sku), content_type: "product" }, p.transactionId);
    adsConversion(p);
  },
};

// UTM/реферер — пазят се само в sessionStorage и се изпращат с поръчката само при съгласие
export function captureAttribution() {
  try {
    if (sessionStorage.getItem("lz-attr")) return;
    const u = new URL(window.location.href);
    const a: Record<string, string> = {};
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "gbraid", "wbraid", "fbclid"]) {
      const v = u.searchParams.get(k);
      if (v) a[k] = v.slice(0, 150);
    }
    if (document.referrer && !document.referrer.includes(window.location.host)) a.referrer = document.referrer.slice(0, 300);
    a.landing = u.pathname.slice(0, 300);
    sessionStorage.setItem("lz-attr", JSON.stringify(a));
  } catch {}
}

export function readAttribution(): Record<string, string> | undefined {
  try {
    return JSON.parse(sessionStorage.getItem("lz-attr") || "null") ?? undefined;
  } catch {
    return undefined;
  }
}

const cookieValue = (name: string) => {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : undefined;
};

// Идентификатор на браузъра в GA4 от бисквитката _ga („GA1.1.123456789.1700000000“ → „123456789.1700000000“).
// Нужен е за сървърния резервен запис на покупка (Measurement Protocol).
export function gaClientId(): string | undefined {
  const m = cookieValue("_ga")?.match(/^GA\d\.\d+\.(\d+\.\d+)$/);
  return m?.[1];
}

// Атрибуция към поръчката — само при съгласие; ga_client_id само при аналитично
export function attributionForOrder(consent: { analytics: boolean; marketing: boolean } | null | undefined): Record<string, string> | undefined {
  if (!consent || (!consent.analytics && !consent.marketing)) return undefined;
  const a = { ...(readAttribution() ?? {}) };
  const id = consent.analytics ? gaClientId() : undefined;
  if (id) a.ga_client_id = id;
  return a;
}
