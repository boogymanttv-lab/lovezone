import Link from "next/link";
import type { StoreData } from "@/lib/types";
import { ProductCard } from "./ProductCard";

// Показва се на началната страница само когато в магазина има и други продукти освен водещия
export function HomeShop({ store }: { store: StoreData }) {
  const others = store.catalog.filter((c) => c.product.id !== store.product.id).slice(0, 4);
  if (!others.length) return null;
  return (
    <section className="shell mt-14 md:mt-20" aria-labelledby="magazin-h">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Продукти</p>
          <h2 id="magazin-h" className="mt-2 text-[1.6rem] leading-tight md:text-display-l">Още за вашата вечер</h2>
        </div>
        <Link href="/magazin" className="link shrink-0 text-sm">Всички продукти →</Link>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
        {others.map((c) => (
          <li key={c.product.id}><ProductCard entry={c} flagshipSlug={store.product.slug} /></li>
        ))}
      </ul>
    </section>
  );
}
