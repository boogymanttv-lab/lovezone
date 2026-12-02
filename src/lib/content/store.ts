import { ensureKeys } from "@/lib/integrations/keys";
import "server-only";
import { cache } from "react";
import { defaultContent, defaultOffers, defaultProduct, defaultSettings } from "@/data/defaults";
import type { ClientStore, Content, Offer, Product, PublicReview, Settings, StoreData } from "@/lib/types";
import { failSoft, hasDb, markBuildDbDown, retryAtBuild, sql, withTimeout } from "@/lib/db/client";

type Row = Record<string, unknown>;

export const mapProduct = (r: Row): Product => ({
  id: r.id as string,
  slug: r.slug as string,
  name: r.name as string,
  fullName: r.full_name as string,
  headline: r.headline as string,
  subhead: r.subhead as string,
  description: r.description as string,
  minAge: (r.min_age as number | null) ?? null,
  images: (r.images as Product["images"]) ?? [],
  video: (r.video as Product["video"]) ?? null,
  gtin: (r.gtin as string | null) ?? null,
  contentConfirmed: Boolean(r.content_confirmed),
  seoTitle: (r.seo_title as string | null) ?? null,
  seoDescription: (r.seo_description as string | null) ?? null,
});

export const mapOffer = (r: Row): Offer => ({
  id: r.id as string,
  code: r.code as string,
  title: r.title as string,
  short: r.short as string,
  description: r.description as string,
  units: r.units as number,
  priceMinor: r.price_minor as number,
  compareAtMinor: (r.compare_at_minor as number | null) ?? null,
  sku: r.sku as string,
  badge: (r.badge as string | null) ?? null,
  active: Boolean(r.active),
  sortOrder: r.sort_order as number,
});

// Слива записаното в базата върху стойностите по подразбиране (нови полета не чупят стари записи)
function merge<T>(base: T, value: unknown): T {
  if (!value || typeof value !== "object" || Array.isArray(value)) return (value as T) ?? base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    const b = (base as Record<string, unknown>)[k];
    out[k] = b && typeof b === "object" && !Array.isArray(b) && v && typeof v === "object" && !Array.isArray(v) ? merge(b, v) : v;
  }
  return out as T;
}

export async function loadSettings(): Promise<Settings> {
  const rows = await sql()`select key, value from site_settings`;
  const s = structuredClone(defaultSettings) as Settings;
  for (const r of rows) {
    const k = r.key as keyof Settings;
    if (k in s) (s as Record<string, unknown>)[k] = merge(s[k], r.value);
  }
  return s;
}

export async function loadContent(): Promise<Content> {
  const rows = await sql()`select key, value from content_blocks`;
  const c = structuredClone(defaultContent) as Content;
  for (const r of rows) {
    const k = r.key as keyof Content;
    if (k in c) (c as Record<string, unknown>)[k] = Array.isArray(c[k]) ? r.value : merge(c[k], r.value);
  }
  return c;
}

const fallback = (): StoreData => ({
  product: defaultProduct,
  offers: defaultOffers,
  inventory: { stock: 0, trackStock: false },
  settings: defaultSettings,
  content: defaultContent,
  reviews: [],
  fromDatabase: false,
});

// Страниците са готови (статични) и се обновяват при промяна от админа или на 5 минути.
// Ако базата не отговори при обновяване: на живо — остава последната готова версия; при build — резервни данни.
const mem = globalThis as unknown as { __lzLastStore?: StoreData };

export const getStore = cache(async (): Promise<StoreData> => {
  if (!hasDb()) return fallback();
  await ensureKeys();
  try {
    const data = await retryAtBuild(() => withTimeout(readStore(), 4000));
    if (data.fromDatabase) mem.__lzLastStore = data;
    return data;
  } catch (e) {
    console.error("[store] базата не отговори:", (e as Error).message);
    markBuildDbDown();
    if (mem.__lzLastStore) return mem.__lzLastStore;
    if (failSoft()) return fallback();
    throw e;
  }
});

async function readStore(): Promise<StoreData> {
  {
    const db = sql();
    const [p] = await db`select * from products where active order by created_at limit 1`;
    if (!p) return fallback();
    const [offers, inv, settings, content, reviews] = await Promise.all([
      db`select * from product_offers where product_id = ${p.id as string} and active order by sort_order, price_minor`,
      db`select stock, track_stock from inventory where product_id = ${p.id as string}`,
      loadSettings(),
      loadContent(),
      db`select id, author, city, rating, title, body, review_date, verified_purchase from reviews
         where status = 'approved' and permission order by review_date desc limit 30`,
    ]);
    return {
      product: mapProduct(p),
      offers: offers.map(mapOffer),
      inventory: inv[0] ? { stock: inv[0].stock as number, trackStock: Boolean(inv[0].track_stock) } : { stock: 0, trackStock: false },
      settings,
      content,
      reviews: reviews.map(
        (r): PublicReview => ({
          id: r.id as string,
          author: r.author as string,
          city: (r.city as string | null) ?? null,
          rating: r.rating as number,
          title: r.title as string,
          body: r.body as string,
          date: new Date(r.review_date as string).toISOString().slice(0, 10),
          verified: Boolean(r.verified_purchase),
        }),
      ),
      fromDatabase: true,
    };
  }
}

export function toClientStore(s: StoreData): ClientStore {
  const minUnits = Math.min(...s.offers.map((o) => o.units), 1);
  return {
    product: { name: s.product.name, fullName: s.product.fullName, images: s.product.images, minAge: s.product.minAge },
    offers: s.offers,
    shipping: s.settings.shipping,
    salesEnabled: s.settings.store.salesEnabled && s.fromDatabase,
    soldOut: s.inventory.trackStock && s.inventory.stock < minUnits,
    contact: { phone: s.settings.contact.phone, email: s.settings.contact.email },
    consentVersion: s.settings.store.consentVersion,
  };
}
