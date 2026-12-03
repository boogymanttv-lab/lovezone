import Link from "next/link";
import type { Post } from "@/lib/blog/repo";

const items: { href: string; title: string; text: string }[] = [
  { href: "/produkt", title: "Какво включва играта?", text: "Съдържанието на кутията, за кого е подходяща и защо работи." },
  { href: "/kak-raboti", title: "Какво се играе?", text: "Стъпките от отварянето на кутията до първата ви игра." },
  { href: "/otzivi", title: "Отзиви от други двойки?", text: "Реални отзиви от хора, които вече са играли." },
  { href: "/dostavka-i-plashtane", title: "Доставка и плащане?", text: "Цени, срокове, наложен платеж или карта и дискретна опаковка." },
];

export function HomeExplore() {
  return (
    <section aria-labelledby="explore-h" className="shell mt-10 md:mt-14">
      <h2 id="explore-h" className="text-[13px] font-semibold" style={{ color: "var(--pink-text)" }}>Преди да поръчате</h2>
      <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
        {items.map((it) => (
          <li key={it.href}>
            <Link href={it.href} className="neon-card flex h-full flex-col px-4 py-4 md:px-5 md:py-5">
              <span className="text-[15px] font-bold leading-tight md:text-[17px]">{it.title}</span>
              <span className="mt-1.5 text-[12px] leading-[1.35] text-ink-soft md:text-[13px]">{it.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const Chevron = () => (
  <svg aria-hidden width="26" height="54" viewBox="0 0 26 54" fill="none" stroke="rgb(255 255 255 / .16)" strokeWidth="1.5" className="hidden shrink-0 md:block">
    <path d="m4 4 18 23L4 50" />
  </svg>
);

export function LatestPosts({ posts }: { posts: Post[] }) {
  if (!posts.length) return null;
  return (
    <section aria-labelledby="blog-h" className="shell pt-10 md:pt-14">
      <h2 id="blog-h" className="text-[1.6rem] font-bold leading-tight md:text-[2rem]">
        Идеи за вашата <span className="italic" style={{ color: "var(--pink-text)" }}>вечер</span>
      </h2>
      <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:gap-5">
        {posts.map((p, i) => (
          <div key={p.id} className="contents">
            {i > 0 && <Chevron />}
            <article className="flex-1">
              <Link href={`/blog/${p.slug}`} prefetch={false} className="block rounded-[26px] bg-white/[.09] px-5 py-5 shadow-[0_12px_30px_rgb(0_0_0/.3)] transition-colors hover:bg-white/[.13] md:min-h-[170px] md:px-6 md:py-6">
                <h3 className="line-clamp-2 text-[15px] font-bold leading-snug md:text-[16px]">{p.title}</h3>
                {p.excerpt && <p className="mt-2 line-clamp-3 text-[12.5px] leading-[1.4] text-ink-soft md:text-[13px]">{p.excerpt}</p>}
                <span className="mt-3 inline-block text-[11.5px] underline underline-offset-4">Прочети статията</span>
              </Link>
            </article>
          </div>
        ))}
      </div>
    </section>
  );
}
