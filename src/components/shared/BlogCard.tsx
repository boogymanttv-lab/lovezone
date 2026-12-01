import Link from "next/link";
import { formatDate, type Post } from "@/lib/blog/repo";
import { readingMinutes } from "@/lib/blog/slug";

export function BlogCard({ post, priority = false, heading: H = "h3" }: { post: Post; priority?: boolean; heading?: "h2" | "h3" }) {
  return (
    <article className="group">
      <Link href={`/blog/${post.slug}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-cream-deep">
          {post.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.coverUrl}
              alt={post.coverAlt || post.title}
              loading={priority ? "eager" : "lazy"}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
          ) : (
            <span aria-hidden className="absolute inset-0 grid place-items-center font-serif text-6xl italic text-wine/70">LZ</span>
          )}
        </div>
        <p className="mt-5 text-xs uppercase tracking-[0.14em] text-ink-mute">
          {post.publishedAt ? formatDate(post.publishedAt) : ""} · {readingMinutes(post.body)} мин четене
        </p>
        <H className="mt-2 text-[1.5rem] leading-tight transition-colors group-hover:text-wine md:text-[1.7rem]">{post.title}</H>
        {post.excerpt && <p className="mt-3 text-[15px] leading-7 text-ink-soft">{post.excerpt}</p>}
        <span className="link mt-4 inline-block text-sm">Прочети статията</span>
      </Link>
    </article>
  );
}
