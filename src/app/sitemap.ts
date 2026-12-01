import type { MetadataRoute } from "next";
import { listPublished } from "@/lib/blog/repo";
import { getStore } from "@/lib/content/store";
import { siteUrl } from "@/lib/seo/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { settings, reviews } = await getStore();
  if (settings.store.mode !== "live") return []; // в режим „преглед“ нищо не се индексира
  const posts = await listPublished();
  const pages: [string, number][] = [
    ["/", 1], ["/produkt", 0.9], ["/kak-raboti", 0.7], ["/dostavka-i-plashtane", 0.6], ["/vrashtane-i-zamyana", 0.5], ["/faq", 0.5], ["/kontakti", 0.5],
    ["/obshti-usloviya", 0.2], ["/poveritelnost", 0.2], ["/politika-za-biskvitki", 0.2],
  ];
  // Празни страници (без отзиви / статии) са noindex и не влизат в картата на сайта
  if (reviews.length) pages.push(["/otzivi", 0.6]);
  if (posts.length) pages.push(["/blog", 0.7]);
  const url = (p: string) => new URL(p, siteUrl()).toString();
  return [
    ...pages.map(([path, priority]) => ({ url: url(path), lastModified: new Date(), priority })),
    ...posts.map((p) => ({ url: url(`/blog/${p.slug}`), lastModified: new Date(p.updatedAt), priority: 0.7 })),
  ];
}
