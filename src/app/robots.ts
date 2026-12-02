import type { MetadataRoute } from "next";
import { getStore } from "@/lib/content/store";
import { siteUrl } from "@/lib/seo/site-url";

export const revalidate = 300;

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { settings } = await getStore();
  if (settings.store.mode !== "live") return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/porachka", "/akaunt", "/prosledi-porachka", "/api/", "/admin"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
