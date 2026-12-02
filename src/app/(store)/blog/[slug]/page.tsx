import { FitImage } from "@/components/shared/FitImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogCard } from "@/components/shared/BlogCard";
import { AddToCartButton } from "@/components/shared/AddToCartButton";
import { SelectedPrice } from "@/components/shared/Price";
import { JsonLd } from "@/components/shared/JsonLd";
import { formatDate, getPublished, listPublished } from "@/lib/blog/repo";
import { buildDbDown } from "@/lib/db/client";
import { renderMarkdown } from "@/lib/blog/markdown";
import { readingMinutes } from "@/lib/blog/slug";
import { getStore } from "@/lib/content/store";
import { articleLd, buildMeta, postBreadcrumbLd } from "@/lib/seo";


type Props = { params: Promise<{ slug: string }> };

// Публикуваните статии са готови още при build; нови се правят при първо посещение. Обновяване: при запис в админа или на 5 минути.
export async function generateStaticParams() {
  return (await listPublished(500)).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props) {
  const post = await getPublished((await params).slug);
  if (!post) return { title: "Статията не е намерена", robots: { index: false, follow: false } };
  return buildMeta({
    title: post.seoTitle || `${post.title} | LoveZone`,
    description: post.seoDescription || post.excerpt.slice(0, 155),
    path: `/blog/${post.slug}`,
    image: post.coverUrl || undefined,
    article: { publishedTime: post.publishedAt!, modifiedTime: post.updatedAt, author: post.author },
  });
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPublished(slug);
  if (!post) {
    // Базата падна по време на build: не записваме статията като „няма такава“ — build-ът спира и остава старата версия на сайта
    if (buildDbDown()) throw new Error("Базата не отговори при build — пуснете Redeploy");
    notFound();
  }
  const [more, { product }] = await Promise.all([listPublished(3, slug), getStore()]);
  const description = post.seoDescription || post.excerpt;

  return (
    <article>
      <JsonLd data={postBreadcrumbLd(post.title, post.slug)} />
      <JsonLd data={articleLd({ title: post.title, description, slug: post.slug, image: post.coverUrl, publishedAt: post.publishedAt!, updatedAt: post.updatedAt, author: post.author })} />

      <header className="shell pt-12 md:pt-20">
        <nav aria-label="Път" className="text-xs text-ink-mute">
          <Link href="/" className="hover:text-ink">Начало</Link> / <Link href="/blog" className="hover:text-ink">Блог</Link>
        </nav>
        <p className="eyebrow mt-6">
          {formatDate(post.publishedAt!)} · {readingMinutes(post.body)} мин четене
        </p>
        <h1 className="mt-4 max-w-4xl text-[2.4rem] leading-[1.05] md:text-display-xl">{post.title}</h1>
        {post.excerpt && <p className="mt-6 max-w-2xl text-[17px] leading-8 text-ink-soft">{post.excerpt}</p>}
        <div className="rule mt-8" />
      </header>

      {post.coverUrl && (
        <div className="shell mt-10">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[22px] bg-cream-deep">
            <FitImage plain priority lazy={false} src={post.coverUrl} alt={post.coverAlt || post.title} />
          </div>
        </div>
      )}

      <div className="shell mt-10 md:grid md:grid-cols-12">
        <div className="text-[17px] leading-8 text-ink md:col-span-8 md:col-start-3">{renderMarkdown(post.body)}</div>
      </div>

      <aside aria-label="Към играта" className="shell mt-16 md:mt-24">
        <div className="neon-panel grid overflow-hidden rounded-[28px] text-snow md:grid-cols-[1fr_auto] md:items-center">
          <div className="p-7 md:p-12">
            <p className="eyebrow text-gold-soft">LoveZone</p>
            <h2 className="mt-3 text-[1.8rem] leading-tight md:text-[2.4rem]">{product.name} — играта за вечер само за двама</h2>
            <SelectedPrice className="mt-4 font-serif text-2xl" />
          </div>
          <div className="px-7 pb-7 md:p-12">
            <AddToCartButton className="h-14 w-full !bg-white !bg-none text-[15px] !text-[#be123c] !animate-none md:w-auto md:px-10" />
            <Link href="/produkt" className="mt-4 block text-center text-[13px] text-snow/80 underline">Какво включва кутията</Link>
          </div>
        </div>
      </aside>

      {more.length > 0 && (
        <section aria-labelledby="more-h" className="shell mt-20 md:mt-28">
          <h2 id="more-h" className="text-[1.8rem] leading-tight md:text-display-l">Още от блога</h2>
          <div className="mt-8 grid gap-6 md:mt-10 md:grid-cols-3 md:gap-8">
            {more.map((p) => <BlogCard key={p.id} post={p} />)}
          </div>
        </section>
      )}
    </article>
  );
}
