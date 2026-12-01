import "server-only";
import { hasDb, sql, withTimeout } from "@/lib/db/client";
import { cached } from "@/lib/db/cache";

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  coverUrl: string | null;
  coverAlt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  author: string;
  status: "draft" | "published";
  publishedAt: string | null;
  updatedAt: string;
};

const map = (r: Record<string, unknown>): Post => ({
  id: r.id as string,
  slug: r.slug as string,
  title: r.title as string,
  excerpt: r.excerpt as string,
  body: r.body as string,
  coverUrl: (r.cover_url as string) ?? null,
  coverAlt: (r.cover_alt as string) ?? null,
  seoTitle: (r.seo_title as string) ?? null,
  seoDescription: (r.seo_description as string) ?? null,
  author: r.author as string,
  status: r.status as "draft" | "published",
  publishedAt: r.published_at ? new Date(r.published_at as string).toISOString() : null,
  updatedAt: new Date(r.updated_at as string).toISOString(),
});

// Публично се виждат само публикувани статии с дата, която вече е настъпила (позволява планиране)
// Вътрешните функции хвърлят при грешка (за да не се кешира празен резултат), външните връщат празно
const readList = cached(
  async (limit: number, excludeSlug: string): Promise<Post[]> => {
    const rows = await withTimeout(sql()`
      select * from blog_posts
      where status = 'published' and published_at <= now() and slug <> ${excludeSlug}
      order by published_at desc limit ${limit}`);
    return rows.map(map);
  },
  "blog-list-v1",
);

const readOne = cached(
  async (slug: string): Promise<Post | null> => {
    const [r] = await withTimeout(sql()`select * from blog_posts where slug = ${slug} and status = 'published' and published_at <= now()`);
    return r ? map(r) : null;
  },
  "blog-post-v1",
);

export async function listPublished(limit = 100, excludeSlug?: string): Promise<Post[]> {
  if (!hasDb()) return [];
  try {
    return await readList(limit, excludeSlug ?? "");
  } catch {
    return [];
  }
}

export async function getPublished(slug: string): Promise<Post | null> {
  if (!hasDb()) return null;
  try {
    return await readOne(slug);
  } catch {
    return null;
  }
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("bg-BG", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Sofia" });
