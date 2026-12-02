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
    <section aria-labelledby="explore-h" className="shell mt-20 md:mt-32">
      <p className="eyebrow">Открийте LoveZone</p>
      <h2 id="explore-h" className="mt-3 max-w-2xl text-[2rem] leading-[1.08] md:text-display-l">
        Всичко, което искате да знаете <span className="italic text-wine">преди да поръчате</span>
      </h2>
      <ul className="mt-10 border-t border-ink md:grid md:grid-cols-2 md:gap-x-12">
        {items.map((it, i) => (
          <li key={it.href} className="border-b border-cream-line">
            <Link href={it.href} className="group grid grid-cols-[44px_1fr_auto] items-baseline gap-4 py-6 md:py-8">
              <span aria-hidden className="font-serif text-2xl italic text-gold">{i + 1}</span>
              <span>
                <span className="block text-[1.35rem] leading-tight transition-colors group-hover:text-wine md:text-[1.6rem]">{it.title}</span>
                <span className="mt-1 block text-[15px] leading-6 text-ink-soft">{it.text}</span>
              </span>
              <span aria-hidden className="text-xl transition-transform group-hover:translate-x-1">→</span>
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
    <section aria-labelledby="blog-h" className="shell mt-20 md:mt-32">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Блог</p>
          <h2 id="blog-h" className="mt-3 text-[2rem] leading-[1.08] md:text-display-l">Идеи за вашата <span className="italic text-wine">вечер</span></h2>
        </div>
        <Link href="/blog" className="link hidden text-sm md:inline">Всички статии</Link>
      </div>
      <div className="mt-8 grid gap-6 md:mt-10 md:grid-cols-3 md:gap-8">
        {posts.map((p) => <BlogCard key={p.id} post={p} />)}
      </div>
      <Link href="/blog" className="link mt-8 inline-block text-sm md:hidden">Всички статии</Link>
    </section>
  );
}
