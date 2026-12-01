// Една статия за блога — всички полета, които се попълват в Админ → Блог
export type BlogSeed = {
  slug: string;
  title: string;
  excerpt: string;
  seoTitle: string;
  seoDescription: string;
  coverAlt: string; // описание на корицата (alt) — снимката се качва от админ панела
  author: string;
  body: string; // облекчен markdown (виж src/lib/blog/markdown.tsx)
};
