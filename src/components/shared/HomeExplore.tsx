import Link from "next/link";
import { BlogCard } from "./BlogCard";
import type { Post } from "@/lib/blog/repo";

const items: { href: string; title: string; text: string }[] = [
  { href: "/produkt", title: "Какво включва играта", text: "Съдържанието на кутията, за кого е подходяща и защо работи." },
  { href: "/kak-raboti", title: "Как се играе", text: "Стъпките от отварянето на кутията до първата ви игра." },
  { href: "/otzivi", title: "Какво казват двойките", text: "Реални отзиви от хора, които вече са играли." },
  { href: "/dostavka-i-plashtane", title: "Доставка и плащане", text: "Цени, срокове, наложен платеж и дискретна опаковка." },
];

export function HomeExplore() {
  return (
    <section aria-labelledby="explore-h" className="shell mt-10 md:mt-14">
      <h2 id="explore-h" className="eyebrow">Преди да поръчате</h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {items.map((it, i) => (
          <li key={it.href}>
            <Link href={it.href} className="group flex h-full flex-col border-y border-cream-line px-1 py-4 transition-colors hover:border-wine md:py-5">
              <span aria-hidden className="font-serif text-lg italic text-gold">{i + 1}</span>
              <span className="mt-1 text-[1.05rem] leading-tight transition-colors group-hover:text-wine md:text-[1.15rem]">{it.title}</span>
              <span className="mt-1.5 line-clamp-3 text-[13px] leading-5 text-ink-soft">{it.text}</span>
              <span aria-hidden className="mt-auto pt-3 text-base transition-transform group-hover:translate-x-1">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LatestPosts({ posts }: { posts: Post[] }) {
  if (!posts.length) return null;
  return (
    <section aria-labelledby="blog-h" className="shell mt-10 md:mt-14">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Блог</p>
          <h2 id="blog-h" className="mt-2 text-[1.5rem] leading-tight md:text-[2rem]">Идеи за вашата <span className="italic text-wine">вечер</span></h2>
        </div>
        <Link href="/blog" className="link hidden text-sm md:inline">Всички статии</Link>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-3 md:gap-6">
        {posts.map((p) => <BlogCard key={p.id} post={p} />)}
      </div>
      <Link href="/blog" className="link mt-5 inline-block text-sm md:hidden">Всички статии</Link>
    </section>
  );
}
