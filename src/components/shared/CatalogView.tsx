import { descendantIds, countByCategory } from "@/lib/catalog/tree";
import type { CatalogProduct, Category } from "@/lib/types";
import { CatalogFilter } from "./CatalogFilter";
import { ProductCard } from "./ProductCard";

// Сървърна обвивка: подготвя картите и данните за филтъра с отметки
export function CatalogView({ catalog, categories, flagshipSlug, initial = [], empty }: {
  catalog: CatalogProduct[];
  categories: Category[];
  flagshipSlug: string;
  initial?: string[];
  empty: React.ReactNode;
}) {
  const counts = countByCategory(catalog, categories);
  const shown = categories.filter((c) => (counts.get(c.id) ?? 0) > 0);
  const descendants: Record<string, string[]> = {};
  for (const c of categories) descendants[c.id] = descendantIds(categories, c.id);
  return (
    <CatalogFilter
      items={catalog.map((c, i) => ({ id: c.product.id, categoryId: c.product.categoryId, node: <ProductCard entry={c} flagshipSlug={flagshipSlug} priority={i < 4} /> }))}
      categories={shown.map((c) => ({ id: c.id, name: c.name, parentId: c.parentId, count: counts.get(c.id) ?? 0 }))}
      descendants={descendants}
      initial={initial}
      empty={empty}
    />
  );
}
