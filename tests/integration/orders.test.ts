import { randomUUID } from "crypto";
import { beforeAll, describe, expect, it } from "vitest";
import postgres from "postgres";
import { resetDb, TEST_URL } from "./setup";

const run = TEST_URL ? describe : describe.skip;

run("поръчки срещу реален Postgres", () => {
  let createOrder: typeof import("@/lib/orders/create").createOrder;
  let changeStatus: typeof import("@/lib/orders/ops").changeStatus;
  let applyPayment: typeof import("@/lib/orders/payment").applyPayment;
  let claimWebhook: typeof import("@/lib/orders/payment").claimWebhook;
  let orderSchema: typeof import("@/lib/validation").orderSchema;
  let db: postgres.Sql;
  const actor = { id: "00000000-0000-0000-0000-000000000000", email: "test" };

  beforeAll(async () => {
    await resetDb();
    ({ createOrder } = await import("@/lib/orders/create"));
    ({ changeStatus } = await import("@/lib/orders/ops"));
    ({ applyPayment, claimWebhook } = await import("@/lib/orders/payment"));
    ({ orderSchema } = await import("@/lib/validation"));
    db = postgres(TEST_URL!, { max: 2 });
  });

  const input = (over: Record<string, unknown> = {}) =>
    orderSchema.parse({
      idempotencyKey: randomUUID(),
      firstName: "Иван", lastName: "Петров", phone: "0888123456", email: "ivan@example.com",
      carrier: "econt", deliveryType: "office", officeCode: "1234", officeName: "Младост 1", city: "София",
      payment: "cod", terms: true, adult: true, lines: [{ code: "single", qty: 1 }], ...over,
    });
  const ctx = { ip: "127.0.0.1", userAgent: "vitest" };

  it("сървърът изчислява сумите и прави snapshot на пакета", async () => {
    const r = await createOrder(input(), ctx);
    const [o] = await db`select * from orders where number = ${r.number}`;
    expect(o.total_minor).toBe(2990 + 350);
    const [i] = await db`select * from order_items where order_id = ${o.id}`;
    expect(i.title).toBe("LoveZone");
    expect(i.unit_price_minor).toBe(2990);
    await db`update product_offers set price_minor = 3500 where code = 'single'`;
    const [again] = await db`select unit_price_minor from order_items where order_id = ${o.id}`;
    expect(again.unit_price_minor).toBe(2990);
    await db`update product_offers set price_minor = 2990 where code = 'single'`;
  });

  it("идемпотентност: повторена и паралелна заявка не създават дубликат", async () => {
    const d = input();
    const [a, b, c] = await Promise.all([createOrder(d, ctx), createOrder(d, ctx), createOrder(d, ctx)]);
    expect(new Set([a.number, b.number, c.number]).size).toBe(1);
    const [{ n }] = await db`select count(*)::int as n from orders where idempotency_key = ${d.idempotencyKey}`;
    expect(n).toBe(1);
    expect(a.token).toBe(b.token);
  });

  it("наличност: намалява, отказва при недостиг и се връща при отказ", async () => {
    const [{ stock: before }] = await db`select stock from inventory`;
    const r = await createOrder(input({ lines: [{ code: "duo", qty: 1 }] }), ctx);
    const [{ stock: after }] = await db`select stock from inventory`;
    expect(after).toBe(before - 2);
    await expect(createOrder(input({ lines: [{ code: "single", qty: 10 }] }), ctx)).rejects.toThrow(/Наличността|изчерпан/);
    await changeStatus(r.orderId, "cancelled", actor, "тест");
    const [{ stock: restored }] = await db`select stock from inventory`;
    expect(restored).toBe(before);
  });

  it("код с лимит 1 се използва само веднъж дори при паралелни поръчки", async () => {
    await db`insert into discount_codes (code, kind, value, usage_limit) values ('ONCE', 'percent', 10, 1)`;
    await db`update inventory set stock = 100`;
    const results = await Promise.allSettled([
      createOrder(input({ discountCode: "ONCE", phone: "0888000001" }), ctx),
      createOrder(input({ discountCode: "ONCE", phone: "0888000002" }), ctx),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const [{ used_count }] = await db`select used_count from discount_codes where code = 'ONCE'`;
    expect(used_count).toBe(1);
  });

  it("офис, който не е в кеша на куриера, се отхвърля", async () => {
    await expect(createOrder(input({ officeCode: "9999" }), ctx)).rejects.toThrow(/офис/);
  });

  it("картово плащане: само проверено събитие с точна сума маркира „платено“; webhook-ът е идемпотентен", async () => {
    await db`update payments set provider_reference = null where false`;
    // Симулираме вече създадена поръчка с карта (без реален Stripe)
    const r = await createOrder(input(), ctx);
    const [o] = await db`select id from orders where number = ${r.number}`;
    await db`update orders set payment_method = 'card', payment_status = 'pending' where id = ${o.id}`;
    await db`update payments set provider = 'stripe', provider_reference = 'cs_test_1', status = 'pending' where order_id = ${o.id}`;
    const ev = { kind: "payment" as const, eventId: "evt_1", type: "checkout.session.completed", reference: "cs_test_1", status: "paid" as const, currency: "EUR", orderId: o.id as string };

    await expect(applyPayment("stripe", { ...ev, amountMinor: 1 })).rejects.toThrow(/Сумата/);
    expect((await db`select payment_status from orders where id = ${o.id}`)[0].payment_status).toBe("pending");

    expect(await claimWebhook("stripe", "evt_1", ev.type)).toBe(true);
    expect(await applyPayment("stripe", { ...ev, amountMinor: 3340 })).toBe("paid");
    expect(await claimWebhook("stripe", "evt_1", ev.type)).toBe(false);
    expect(await applyPayment("stripe", { ...ev, amountMinor: 3340 })).toBe("noop");
    expect((await db`select payment_status from orders where id = ${o.id}`)[0].payment_status).toBe("paid");
  });

  it("неуспешно плащане отказва поръчката и връща наличността", async () => {
    const [{ stock: s0 }] = await db`select stock from inventory`;
    const r = await createOrder(input(), ctx);
    const [o] = await db`select id from orders where number = ${r.number}`;
    await db`update orders set payment_method = 'card', payment_status = 'pending' where id = ${o.id}`;
    await db`update payments set provider = 'stripe', provider_reference = 'cs_test_2', status = 'pending' where order_id = ${o.id}`;
    await applyPayment("stripe", { kind: "payment", eventId: "evt_2", type: "checkout.session.expired", reference: "cs_test_2", status: "failed", amountMinor: 0, currency: "EUR", orderId: o.id as string });
    const [x] = await db`select order_status, payment_status from orders where id = ${o.id}`;
    expect(x).toMatchObject({ order_status: "cancelled", payment_status: "failed" });
    expect((await db`select stock from inventory`)[0].stock).toBe(s0);
  });

  it("забранени преходи между статуси", async () => {
    const r = await createOrder(input(), ctx);
    await expect(changeStatus(r.orderId, "delivered", actor)).rejects.toThrow();
  });

  it("purchase ledger връща данните само веднъж", async () => {
    const { POST } = await import("@/app/api/orders/purchase-event/route");
    const r = await createOrder(input(), ctx);
    const call = () => POST(new Request("http://localhost/api/orders/purchase-event", { method: "POST", body: JSON.stringify({ token: r.token }), headers: { "content-type": "application/json" } }));
    expect((await (await call()).json()).fire).toBe(true);
    expect((await (await call()).json()).fire).toBe(false);
  });

  it("проследяването не разкрива данни без втори фактор", async () => {
    const { POST } = await import("@/app/api/tracking/route");
    const r = await createOrder(input(), ctx);
    const call = (contact: string) => POST(new Request("http://localhost/api/tracking", { method: "POST", body: JSON.stringify({ order: r.number, contact }), headers: { "content-type": "application/json" } }));
    const bad = await call("0899999999");
    expect(bad.status).toBe(404);
    const ok = await (await call("0888 123 456")).json();
    expect(ok.number).toBe(r.number);
    expect(JSON.stringify(ok)).not.toMatch(/Петров|ivan@|359888/);
  });
});

run("сигурност на базата (RLS и grants)", () => {
  it("публичните роли anon/authenticated нямат достъп до таблиците", async () => {
    const db = postgres(TEST_URL!, { max: 1, onnotice: () => {} });
    for (const role of ["anon", "authenticated"]) {
      const exists = await db`select 1 from pg_roles where rolname = ${role}`;
      if (!exists.length) continue;
      await expect(db.begin(async (tx) => {
        await tx.unsafe(`set local role ${role}`);
        await tx`select * from orders limit 1`;
      })).rejects.toThrow(/permission denied/);
    }
    const noRls = await db`select tablename from pg_tables t join pg_class c on c.relname = t.tablename where schemaname = 'public' and not c.relrowsecurity`;
    expect(noRls.map((r) => r.tablename)).toEqual([]);
    await db.end();
  });
});
