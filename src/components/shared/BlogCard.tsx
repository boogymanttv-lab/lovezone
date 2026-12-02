import Link from "next/link";
import { formatDate, type Post } from "@/lib/blog/repo";
import { readingMinutes } from "@/lib/blog/slug";

// Телефон: компактен ред (малка снимка вляво, заглавие вдясно). Компютър: малка карта със снимка отгоре.
export function BlogCard({ post, priority = false, heading: H = "h3" }: { post: Post; priority?: boolean; heading?: "h2" | "h3" }) {
  return (
    <article className="group">
      <Link href={`/blog/${post.slug}`} className="flex items-start gap-4 md:block">
        <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden bg-cream-deep sm:w-36 md:aspect-[16/9] md:w-full">
          {post.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.coverUrl}
              alt={post.coverAlt || post.title}
              loading={priority ? "eager" : "lazy"}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
          ) : (
            <span aria-hidden className="absolute inset-0 grid place-items-center font-serif text-3xl italic text-wine/70 md:text-4xl">LZ</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-[0.12em] text-ink-mute md:mt-4">
            {post.publishedAt ? formatDate(post.publishedAt) : ""} · {readingMinutes(post.body)} мин
          </p>
          <H className="mt-1 line-clamp-3 text-[1.05rem] leading-snug transition-colors group-hover:text-wine md:mt-2 md:line-clamp-2 md:text-[1.2rem]">{post.title}</H>
          {post.excerpt && <p className="mt-2 hidden text-[14px] leading-6 text-ink-soft md:line-clamp-2 md:block">{post.excerpt}</p>}
          <span className="link mt-3 hidden text-[13px] md:inline-block">Прочети статията</span>
        </div>
      </Link>
    </article>
  );
}
