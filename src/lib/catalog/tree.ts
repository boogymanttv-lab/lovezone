import type { CatalogProduct, Category } from "@/lib/types";

// Чисти функции за дървото на категориите (категория → подкатегории)
export const topLevel = (cats: Category[]) => cats.filter((c) => !c.parentId || !cats.some((p) => p.id === c.parentId));
export const childrenOf = (cats: Category[], id: string) => cats.filter((c) => c.parentId === id);

// Самата категория и всички нейни подкатегории (за списъка с продукти)
export function descendantIds(cats: Category[], id: string): string[] {
  const out = [id];
  for (let i = 0; i < out.length; i++) for (const c of cats) if (c.parentId === out[i] && !out.includes(c.id)) out.push(c.id);
  return out;
}

// Път от най-горната категория до дадената (за хлебни трохи)
export function trail(cats: Category[], id: string | null): Category[] {
  const out: Category[] = [];
  let cur = id ? cats.find((c) => c.id === id) : undefined;
  while (cur && !out.includes(cur)) {
    out.unshift(cur);
    cur = cur.parentId ? cats.find((c) => c.id === cur!.parentId) : undefined;
  }
  return out;
}

export function productsIn(catalog: CatalogProduct[], cats: Category[], categoryId: string): CatalogProduct[] {
  const ids = new Set(descendantIds(cats, categoryId));
  return catalog.filter((c) => c.product.categoryId && ids.has(c.product.categoryId));
}

// Колко продукта има във всяка категория (с подкатегориите) — празните не се показват публично
export function countByCategory(catalog: CatalogProduct[], cats: Category[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const c of cats) m.set(c.id, productsIn(catalog, cats, c.id).length);
  return m;
}
