import { randomUUID } from "crypto";
import { beforeAll, describe, expect, it } from "vitest";
import postgres from "postgres";
import { resetDb, TEST_URL } from "./setup";

const run = TEST_URL ? describe : describe.skip;

run("каталог: категории и поръчки с различни продукти", () => {
  let createOrder: typeof import("@/lib/orders/create").createOrder;
  let changeStatus: typeof import("@/lib/orders/ops").changeStatus;
  let orderSchema: typeof import("@/lib/validation").orderSchema;
  let readStore: typeof import("@/lib/content/store").getStore;
  let toClientStore: typeof import("@/lib/content/store").toClientStore;
  let db: postgres.Sql;
  const actor = { id: "00000000-0000-0000-0000-000000000000", email: "test" };
  const P2 = "00000000-0000-0000-0000-000000000002";

  beforeAll(async () => {
    await resetDb();
    ({ createOrder } = await import("@/lib/orders/create"));
    ({ changeStatus } = await import("@/lib/orders/ops"));
    ({ orderSchema } = await import("@/lib/validation"));
    ({ getStore: readStore, toClientStore } = await import("@/lib/content/store"));
    db = postgres(TEST_URL!, { max: 2, onnotice: () => {} });
    const { ensureCatalogTables } = await import("@/lib/catalog/schema");
    await ensureCatalogTables();
    const [cat] = await db`insert into categories (slug, name) values ('podaratsi', 'Подаръци') returning id`;
    await db`insert into categories (slug, name, parent_id) values ('za-nego', 'За него', ${cat.id as string})`;
    await db`insert into products (id, slug, name, full_name, active, sort_order, category_id, images)
      values (${P2}, 'svesht', 'Арома свещ', 'Арома свещ за двама', true, 5, ${cat.id as string}, ${db.json([{ src: "/images/gallery-1.jpg", alt: "Свещ" }])})`;
    await db`insert into product_offers (product_id, code, title, units, price_minor, sku, sort_order) values (${P2}, 'svesht-1', 'Арома свещ', 1, 1500, 'SV-1', 1)`;
    await db`insert into inventory (product_id, stock, track_stock) values (${P2}, 3, true)`;
    await db`update inventory set stock = 10 where product_id = '00000000-0000-0000-0000-000000000001'`;
  });

  const input = (lines: { code: string; qty: number }[]) =>
    orderSchema.parse({
      idempotencyKey: randomUUID(),
      firstName: "Иван", lastName: "Петров", phone: "0888123456", email: "ivan@example.com",
      carrier: "econt", deliveryType: "office", officeCode: "1234", officeName: "Младост 1", city: "София",
      payment: "cod", terms: true, adult: true, lines,
    });
  const ctx = { ip: "127.0.0.1", userAgent: "vitest" };
  const stock = async (id: string) => (await db`select stock from inventory where product_id = ${id}`)[0].stock as number;
  const LZ = "00000000-0000-0000-0000-000000000001";

  it("магазинът връща всички продукти, категориите и пакетите на всички в количката", async () => {
    const s = await readStore();
    expect(s.product.slug).toBe("lovezone"); // водещият остава първият
    expect(s.catalog.map((c) => c.product.slug)).toEqual(["lovezone", "svesht"]);
    expect(s.categories.map((c) => c.slug).sort()).toEqual(["podaratsi", "za-nego"]);
    expect(s.catalog[1].product.categoryId).toBe(s.categories.find((c) => c.slug === "podaratsi")!.id);
    const c = toClientStore(s);
    expect(c.offers.map((o) => o.code)).toContain("svesht-1");
    expect(c.products[P2].name).toBe("Арома свещ");
    expect(c.mainProductId).toBe(LZ);
  });

  it("продукт без активни пакети или неактивен не се показва", async () => {
    await db`update products set active = false where id = ${P2}`;
    expect((await readStore()).catalog.length).toBe(1);
    await db`update products set active = true where id = ${P2}`;
  });

  it("смесена поръчка: общи суми и доставка, наличност по продукт", async () => {
    const [a, b] = [await stock(LZ), await stock(P2)];
    const r = await createOrder(input([{ code: "single", qty: 1 }, { code: "svesht-1", qty: 2 }]), ctx);
    const [o] = await db`select * from orders where number = ${r.number}`;
    expect(o.subtotal_minor).toBe(2990 + 3000);
    const items = await db`select offer_code, quantity from order_items where order_id = ${o.id} order by offer_code`;
    expect(items.map((i) => i.offer_code)).toEqual(["single", "svesht-1"]);
    expect(await stock(LZ)).toBe(a - 1);
    expect(await stock(P2)).toBe(b - 2);
    const mv = await db`select product_id, delta from stock_movements where order_id = ${o.id} order by delta`;
    expect(mv.length).toBe(2);
    // отказ връща наличността на ВСИЧКИ продукти
    await changeStatus(r.orderId, "cancelled", actor, "тест");
    expect(await stock(LZ)).toBe(a);
    expect(await stock(P2)).toBe(b);
  });

  it("недостиг на един продукт блокира цялата поръчка без да пипа другия", async () => {
    const before = await stock(LZ);
    await expect(createOrder(input([{ code: "single", qty: 1 }, { code: "svesht-1", qty: 5 }]), ctx)).rejects.toThrow(/Арома свещ/);
    expect(await stock(LZ)).toBe(before);
  });

  it("безплатната доставка се смята върху общата сума на поръчката", async () => {
    await db`update inventory set stock = 100 where product_id = ${P2}`;
    const small = await createOrder(input([{ code: "svesht-1", qty: 1 }]), ctx);
    const big = await createOrder(input([{ code: "svesht-1", qty: 5 }, { code: "single", qty: 2 }]), ctx);
    const [s] = await db`select shipping_minor from orders where number = ${small.number}`;
    const [b] = await db`select shipping_minor, subtotal_minor from orders where number = ${big.number}`;
    expect(s.shipping_minor).toBeGreaterThan(0);
    expect(b.subtotal_minor).toBe(7500 + 5980);
    expect(b.shipping_minor).toBe(0);
  });
});
