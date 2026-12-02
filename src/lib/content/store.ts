import { ensureKeys } from "@/lib/integrations/keys";
import "server-only";
import { cache } from "react";
import { defaultContent, defaultOffers, defaultProduct, defaultSettings } from "@/data/defaults";
import type { CatalogProduct, Category, ClientStore, Content, Inventory, Offer, Product, PublicReview, Settings, StoreData } from "@/lib/types";
import { ensureCatalogTables } from "@/lib/catalog/schema";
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
  categoryId: (r.category_id as string | null) ?? null,
  shortText: (r.short_text as string | null) ?? "",
  sortOrder: (r.sort_order as number | null) ?? 0,
  adultContent: Boolean(r.adult_content),
});

export const mapCategory = (r: Row): Category => ({
  id: r.id as string,
  parentId: (r.parent_id as string | null) ?? null,
  slug: r.slug as string,
  name: r.name as string,
  description: (r.description as string) ?? "",
  image: (r.image as string) ?? "",
  seoTitle: (r.seo_title as string | null) ?? null,
  seoDescription: (r.seo_description as string | null) ?? null,
  sortOrder: (r.sort_order as number) ?? 0,
  active: Boolean(r.active),
});

export const mapOffer = (r: Row): Offer => ({
  id: r.id as string,
  productId: r.product_id as string,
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
  catalog: [{ product: defaultProduct, offers: defaultOffers, inventory: { stock: 0, trackStock: false } }],
  categories: [],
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
  const db = sql();
  await ensureCatalogTables();
  const prods = await db`select * from products where active order by sort_order, created_at`;
  if (!prods.length) return fallback();
  const ids = prods.map((p) => p.id as string);
  const [offers, inv, cats, settings, content, reviews] = await Promise.all([
    db`select * from product_offers where product_id in ${db(ids)} and active order by sort_order, price_minor`,
    db`select product_id, stock, track_stock from inventory where product_id in ${db(ids)}`,
    db`select * from categories where active order by sort_order, name`,
    loadSettings(),
    loadContent(),
    db`select id, author, city, rating, title, body, review_date, verified_purchase from reviews
       where status = 'approved' and permission order by review_date desc limit 30`,
  ]);
  const invBy = new Map<string, Inventory>(inv.map((i) => [i.product_id as string, { stock: i.stock as number, trackStock: Boolean(i.track_stock) }]));
  const catalog: CatalogProduct[] = prods
    .map((p) => ({
      product: mapProduct(p),
      offers: offers.filter((o) => o.product_id === p.id).map(mapOffer),
      inventory: invBy.get(p.id as string) ?? { stock: 0, trackStock: false },
    }))
    .filter((c) => c.offers.length > 0);
  // Продукт без активни пакети не може да се купи, но остава видим само ако е водещият
  const flagship = catalog[0] ?? { product: mapProduct(prods[0]), offers: [], inventory: { stock: 0, trackStock: false } };
  return {
    product: flagship.product,
    offers: flagship.offers,
    inventory: flagship.inventory,
    catalog,
    categories: cats.map(mapCategory),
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

export const allOffers = (s: StoreData): Offer[] => s.catalog.flatMap((c) => c.offers);

// Продуктът е изчерпан, ако следим наличността и не стигат дори за най-малкия пакет
export const isSoldOut = (c: CatalogProduct) => {
  if (!c.inventory.trackStock) return false;
  const min = Math.min(...c.offers.map((o) => o.units), 1);
  return c.inventory.stock < min;
};

export function toClientStore(s: StoreData): ClientStore {
  const products: ClientStore["products"] = {};
  for (const c of s.catalog) products[c.product.id] = { name: c.product.name, slug: c.product.slug, image: c.product.images[0]?.src ?? null, soldOut: isSoldOut(c) };
  return {
    product: { name: s.product.name, fullName: s.product.fullName, images: s.product.images, minAge: s.product.minAge },
    offers: s.catalog.flatMap((c) => c.offers),
    products,
    shipping: s.settings.shipping,
    salesEnabled: s.settings.store.salesEnabled && s.fromDatabase,
    mainProductId: s.product.id,
    contact: { phone: s.settings.contact.phone, email: s.settings.contact.email },
    consentVersion: s.settings.store.consentVersion,
  };
}
