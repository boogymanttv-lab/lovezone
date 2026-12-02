import Link from "next/link";
import { categoryPath, SHOP_PATH } from "@/lib/catalog/paths";
import type { Category } from "@/lib/types";

// Линкове към категории (чипове). `active` е id на текущата категория; без него е избрано „Всички“
export function CategoryChips({ items, active, allLabel = "Всички", showAll = true }: { items: Category[]; active?: string | null; allLabel?: string; showAll?: boolean }) {
  if (!items.length) return null;
  const cls = (on: boolean) =>
    `inline-flex h-10 items-center rounded-full border px-5 text-[13px] transition-colors ${on ? "border-wine bg-wine/15 text-ink shadow-[0_0_20px_-6px_rgba(255,45,85,.7)]" : "border-cream-line text-ink-soft hover:border-wine/50 hover:text-ink"}`;
  return (
    <nav aria-label="Категории" className="shell mt-6">
      <ul className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        {showAll && <li className="shrink-0"><Link href={SHOP_PATH} className={cls(!active)} aria-current={!active ? "page" : undefined}>{allLabel}</Link></li>}
        {items.map((c) => (
          <li key={c.id} className="shrink-0"><Link href={categoryPath(c.slug)} className={cls(active === c.id)} aria-current={active === c.id ? "page" : undefined}>{c.name}</Link></li>
        ))}
      </ul>
    </nav>
  );
}
