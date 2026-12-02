import Link from "next/link";
import { categoryPath, SHOP_PATH } from "@/lib/catalog/paths";
import { childrenOf, countByCategory, topLevel, trail } from "@/lib/catalog/tree";
import type { CatalogProduct, Category } from "@/lib/types";
import { CategoryChips } from "./CategoryChips";
import { ProductCard } from "./ProductCard";

// Каталог: на телефон — чипове над продуктите; на компютър — продукти вляво и филтър по категории вдясно.
export function CatalogView({ list, categories, catalog, flagshipSlug, activeId = null, empty }: {
  list: CatalogProduct[];
  categories: Category[];
  catalog: CatalogProduct[];
  flagshipSlug: string;
  activeId?: string | null;
  empty: React.ReactNode;
}) {
  const counts = countByCategory(catalog, categories);
  const visible = (c: Category) => (counts.get(c.id) ?? 0) > 0;
  const tops = topLevel(categories).filter(visible);
  const open = new Set(trail(categories, activeId).map((c) => c.id)); // отворени групи: пътят до избраната категория
  const row = (c: Category, sub = false) => {
    const on = activeId === c.id;
    return (
      <Link href={categoryPath(c.slug)} aria-current={on ? "page" : undefined}
        className={`flex items-center justify-between gap-3 rounded-soft px-3 py-2 text-[14px] transition-colors ${sub ? "ml-4" : ""} ${on ? "bg-wine/15 text-ink shadow-[0_0_20px_-8px_rgba(255,45,85,.7)]" : "text-ink-soft hover:bg-white/5 hover:text-ink"}`}>
        <span>{c.name}</span>
        <span className="text-xs tabular-nums text-ink-mute">{counts.get(c.id)}</span>
      </Link>
    );
  };

  // Чиповете на телефон: основните категории; при избрана — нейните подкатегории
  const active = activeId ? categories.find((c) => c.id === activeId) : null;
  const root = active ? trail(categories, active.id)[0] : null;
  const mobileChips = root ? childrenOf(categories, root.id).filter(visible) : tops;

  return (
    <>
      {active && (
        <div className="shell mt-4">
          <Link href={root && root.id !== active.id ? categoryPath(root.slug) : SHOP_PATH} className="inline-flex items-center gap-1.5 text-[13px] text-ink-soft hover:text-ink">
            <span aria-hidden>←</span> {root && root.id !== active.id ? root.name : "Всички продукти"}
          </Link>
        </div>
      )}
      <div className="md:hidden">
        <CategoryChips items={mobileChips} active={activeId} showAll={!active} />
      </div>
      <div className={`shell mt-6 md:mt-10 ${tops.length ? "md:grid md:grid-cols-[minmax(0,1fr)_240px] md:gap-10" : ""}`}>
        <div>
          {list.length ? (
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
              {list.map((c, i) => (
                <li key={c.product.id}><ProductCard entry={c} flagshipSlug={flagshipSlug} priority={i < 4} /></li>
              ))}
            </ul>
          ) : empty}
        </div>
        {tops.length > 0 && (
          <aside aria-label="Филтър по категории" className="hidden md:block">
            <div className="sticky top-[96px] rounded-soft border border-cream-line bg-cream-deep/60 p-3">
              <p className="eyebrow px-3 pb-2 pt-1">Категории</p>
              <nav>
                <Link href={SHOP_PATH} aria-current={!activeId ? "page" : undefined}
                  className={`flex items-center justify-between gap-3 rounded-soft px-3 py-2 text-[14px] transition-colors ${!activeId ? "bg-wine/15 text-ink" : "text-ink-soft hover:bg-white/5 hover:text-ink"}`}>
                  <span>Всички продукти</span>
                  <span className="text-xs tabular-nums text-ink-mute">{catalog.length}</span>
                </Link>
                {tops.map((t) => (
                  <div key={t.id}>
                    {row(t)}
                    {(open.has(t.id) ? childrenOf(categories, t.id).filter(visible) : []).map((s) => <div key={s.id}>{row(s, true)}</div>)}
                  </div>
                ))}
              </nav>
            </div>
          </aside>
        )}
      </div>
    </>
  );
}
