import "server-only";
import type { Metadata } from "next";
import { cache } from "react";
import { failSoft, hasDb, markBuildDbDown, retryAtBuild, sql } from "@/lib/db/client";
import { getStore } from "@/lib/content/store";
import type { CatalogProduct, Content, Settings, StoreData } from "@/lib/types";
import { productPath } from "@/lib/catalog/paths";
import { siteUrl } from "./site-url";

type MetaInput = {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  image?: string;
  article?: { publishedTime: string; modifiedTime: string; author: string };
};

const seoOverrides = cache(async () => {
  if (!hasDb()) return new Map<string, { title: string | null; description: string | null; og_image: string | null; noindex: boolean }>();
  try {
    const rows = await retryAtBuild(async () => await sql()`select path, title, description, og_image, noindex from page_seo`);
    return new Map(rows.map((r) => [r.path as string, r as unknown as { title: string | null; description: string | null; og_image: string | null; noindex: boolean }]));
  } catch (e) {
    markBuildDbDown();
    if (failSoft()) return new Map();
    throw e;
  }
});

// Уникален title (≤60) и description (≤155) + canonical, Open Graph и Twitter Card.
// Стойностите могат да се презапишат от админ панела (SEO). В режим „преглед“ всичко е noindex.
export async function buildMeta(input: MetaInput): Promise<Metadata> {
  const [store, overrides] = await Promise.all([getStore(), seoOverrides()]);
  const o = overrides.get(input.path);
  const title = o?.title || input.title;
  const description = o?.description || input.description;
  const image = o?.og_image || input.image || "/images/og.jpg";
  const noindex = input.noindex || o?.noindex || store.settings.store.mode !== "live";
  const url = new URL(input.path, siteUrl()).toString();
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: !input.noindex } : { index: true, follow: true },
    openGraph: {
      ...(input.article
        ? { type: "article" as const, publishedTime: input.article.publishedTime, modifiedTime: input.article.modifiedTime, authors: [input.article.author] }
        : { type: "website" as const }),
      locale: "bg_BG",
      url,
      siteName: "LoveZone",
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

const abs = (p: string) => new URL(p, siteUrl()).toString();

export function organizationLd(s: Settings) {
  const sameAs = Object.values(s.contact.social).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": abs("/#organization"),
    name: "LoveZone",
    ...(s.company.legalName ? { legalName: s.company.legalName } : {}),
    url: siteUrl(),
    logo: s.brand.logoUrl ? abs(s.brand.logoUrl) : abs("/images/logo.png"),
    ...(s.contact.email ? { email: s.contact.email } : {}),
    ...(s.contact.phone ? { telephone: s.contact.phone } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function productLd(store: StoreData, entry?: CatalogProduct) {
  const { settings } = store;
  const flagship = !entry || entry.product.id === store.product.id;
  const { product, offers, inventory } = entry ?? { product: store.product, offers: store.offers, inventory: store.inventory };
  const reviews = flagship ? store.reviews : []; // отзивите са за водещия продукт
  const path = productPath(product.slug, store.product.slug);
  const sh = settings.shipping;
  const multi = offers.length > 1;
  const availability = inventory.trackStock && inventory.stock <= 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock";
  // Условията за доставка/връщане се публикуват само ако търговецът ги е потвърдил
  const shippingDetails = sh.confirmed
    ? {
        "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: (Math.min(sh.carriers.econt.officeMinor, sh.carriers.speedy.officeMinor) / 100).toFixed(2), currency: "EUR" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "BG" },
      }
    : undefined;
  const returnPolicy = settings.store.legalReviewed
    ? {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "BG",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 14,
        returnMethod: "https://schema.org/ReturnByMail",
      }
    : undefined;
  const offer = (o: StoreData["offers"][number]) => ({
    "@type": "Offer",
    name: o.title,
    sku: o.sku,
    price: (o.priceMinor / 100).toFixed(2),
    priceCurrency: "EUR",
    availability,
    itemCondition: "https://schema.org/NewCondition",
    url: abs(path),
    seller: { "@id": abs("/#organization") },
    ...(shippingDetails ? { shippingDetails } : {}),
    ...(returnPolicy ? { hasMerchantReturnPolicy: returnPolicy } : {}),
  });
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": abs(`${flagship ? "/" : path}#product`),
    name: product.fullName,
    description: product.subhead,
    brand: { "@type": "Brand", name: "LoveZone" },
    image: product.images.map((i) => abs(i.src)),
    ...(offers[0] && !multi ? { sku: offers[0].sku } : {}),
    ...(product.gtin ? { gtin: product.gtin } : {}),
    offers: multi
      ? {
          "@type": "AggregateOffer",
          priceCurrency: "EUR",
          lowPrice: (Math.min(...offers.map((o) => o.priceMinor)) / 100).toFixed(2),
          highPrice: (Math.max(...offers.map((o) => o.priceMinor)) / 100).toFixed(2),
          offerCount: offers.length,
          availability,
          offers: offers.map(offer),
        }
      : offers[0] && offer(offers[0]),
  };
  // Рейтинг само от реални, одобрени и видими отзиви
  if (reviews.length) {
    ld.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1),
      reviewCount: reviews.length,
    };
    ld.review = reviews.slice(0, 10).map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.author },
      datePublished: r.date,
      name: r.title,
      reviewBody: r.body,
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
    }));
  }
  return ld;
}

// Семантично маркиране; Google не показва FAQ rich results за търговски сайтове — без обещания.
export function faqLd(items: Content["faq"]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function breadcrumbLd(name: string, path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Начало", item: siteUrl() },
      { "@type": "ListItem", position: 2, name, item: abs(path) },
    ],
  };
}

// Блог: Article + хлебни трохи (Начало → Блог → Статия)
export function articleLd(p: { title: string; description: string; slug: string; image?: string | null; publishedAt: string; updatedAt: string; author: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: p.title.slice(0, 110),
    description: p.description,
    mainEntityOfPage: abs(`/blog/${p.slug}`),
    image: [abs(p.image || "/images/og.jpg")],
    datePublished: p.publishedAt,
    dateModified: p.updatedAt,
    author: { "@type": "Organization", name: p.author },
    publisher: { "@id": abs("/#organization") },
  };
}

export function postBreadcrumbLd(title: string, slug: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Начало", item: siteUrl() },
      { "@type": "ListItem", position: 2, name: "Блог", item: abs("/blog") },
      { "@type": "ListItem", position: 3, name: title, item: abs(`/blog/${slug}`) },
    ],
  };
}
