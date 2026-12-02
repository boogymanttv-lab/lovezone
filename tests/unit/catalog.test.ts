import { describe, expect, it } from "vitest";
import { countByCategory, descendantIds, productsIn, topLevel, trail } from "@/lib/catalog/tree";
import { productPath } from "@/lib/catalog/paths";
import type { CatalogProduct, Category } from "@/lib/types";

const cat = (id: string, parentId: string | null = null): Category => ({ id, parentId, slug: id, name: id, description: "", image: "", seoTitle: null, seoDescription: null, sortOrder: 0, active: true });
const cats = [cat("a"), cat("a1", "a"), cat("a2", "a"), cat("b")];
const prod = (id: string, categoryId: string | null) => ({ product: { id, categoryId }, offers: [], inventory: { stock: 0, trackStock: false } }) as unknown as CatalogProduct;
const catalog = [prod("p1", "a1"), prod("p2", "a"), prod("p3", "b"), prod("p4", null)];

describe("дърво на категориите", () => {
  it("основни категории и подкатегории", () => {
    expect(topLevel(cats).map((c) => c.id)).toEqual(["a", "b"]);
    expect(descendantIds(cats, "a").sort()).toEqual(["a", "a1", "a2"]);
    expect(descendantIds(cats, "b")).toEqual(["b"]);
  });
  it("продуктите на категория включват тези от подкатегориите", () => {
    expect(productsIn(catalog, cats, "a").map((c) => c.product.id).sort()).toEqual(["p1", "p2"]);
    expect(productsIn(catalog, cats, "a1").map((c) => c.product.id)).toEqual(["p1"]);
    const n = countByCategory(catalog, cats);
    expect(n.get("a")).toBe(2);
    expect(n.get("a2")).toBe(0);
  });
  it("хлебни трохи и защита от цикъл", () => {
    expect(trail(cats, "a1").map((c) => c.id)).toEqual(["a", "a1"]);
    expect(trail(cats, null)).toEqual([]);
    const loop = [cat("x", "y"), cat("y", "x")];
    expect(trail(loop, "x").length).toBeLessThanOrEqual(2);
  });
  it("адреси на продукти", () => {
    expect(productPath("lovezone", "lovezone")).toBe("/produkt");
    expect(productPath("svesht", "lovezone")).toBe("/produkt/svesht");
  });
});
