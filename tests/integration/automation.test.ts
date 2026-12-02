import { randomUUID } from "crypto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TEST_URL, resetDb } from "./setup";

const sent: { to: string; subject: string }[] = [];
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: async (m: { to: string; subject: string }) => { sent.push({ to: m.to, subject: m.subject }); return { data: { id: "t" }, error: null }; } };
  },
}));

describe.skipIf(!TEST_URL)("автоматизации: количка, отписване, отзиви", () => {
  beforeAll(async () => {
    await resetDb();
    process.env.RESEND_API_KEY = "re_test";
    process.env.EMAIL_FROM = "LoveZone <test@lovezone.bg>";
    process.env.APP_SECRET = "x".repeat(40);
  });
  beforeEach(() => { sent.length = 0; });

  it("количка → 3 писма в опашката; промяна ги подменя; поръчка ги отменя", async () => {
    const { captureCart, markCartRecovered } = await import("@/lib/marketing/automation");
    const { sql } = await import("@/lib/db/client");
    expect(await captureCart("nope", [{ code: "single", qty: 1 }])).toMatchObject({ ok: false });
    expect(await captureCart("Cart@Test.bg", [{ code: "single", qty: 1 }])).toEqual({ ok: true, scheduled: true });
    let q = await sql()`select template, status, marketing from email_queue where to_email = 'cart@test.bg' order by template`;
    expect(q.map((r) => r.template)).toEqual(["cart_1", "cart_2", "cart_3"]);
    expect(q.every((r) => r.marketing === false && r.status === "pending")).toBe(true);
    // същата количка → без дубли
    await captureCart("cart@test.bg", [{ code: "single", qty: 1 }]);
    expect(await sql()`select 1 from email_queue where to_email = 'cart@test.bg' and status = 'pending'`).toHaveLength(3);
    // друга количка → старите се отменят, нови 3
    await captureCart("cart@test.bg", [{ code: "duo", qty: 1 }]);
    expect(await sql()`select 1 from email_queue where to_email = 'cart@test.bg' and status = 'pending'`).toHaveLength(3);
    expect(await sql()`select 1 from abandoned_carts where email = 'cart@test.bg'`).toHaveLength(1);
    const [code] = await sql()`select * from discount_codes where note = 'Изоставена количка'`;
    expect(code.usage_limit).toBe(1);
    await markCartRecovered("cart@test.bg");
    expect(await sql()`select 1 from email_queue where to_email = 'cart@test.bg' and status = 'pending'`).toHaveLength(0);
    const [c] = await sql()`select status from abandoned_carts where email = 'cart@test.bg'`;
    expect(c.status).toBe("recovered");
  });

  it("опашката праща падналото напомняне само ако количката е отворена", async () => {
    const { captureCart } = await import("@/lib/marketing/automation");
    const { processQueue } = await import("@/lib/email/queue");
    const { sql } = await import("@/lib/db/client");
    await captureCart("due@test.bg", [{ code: "single", qty: 1 }]);
    await sql()`update email_queue set send_after = now() - interval '1 minute' where to_email = 'due@test.bg' and template = 'cart_1'`;
    await processQueue();
    expect(sent.filter((m) => m.to === "due@test.bg")).toHaveLength(1);
    await sql()`update abandoned_carts set status = 'stopped' where email = 'due@test.bg'`;
    await sql()`update email_queue set send_after = now() - interval '1 minute' where to_email = 'due@test.bg'`;
    sent.length = 0;
    await processQueue();
    expect(sent.filter((m) => m.to === "due@test.bg")).toHaveLength(0);
  });

  it("отписване с подписана връзка спира всичко; грешен подпис не прави нищо", async () => {
    const { captureCart, optOut, optoutUrl, isOptedOut } = await import("@/lib/marketing/automation");
    const { sql } = await import("@/lib/db/client");
    await captureCart("out@test.bg", [{ code: "single", qty: 1 }]);
    const u = new URL(optoutUrl("out@test.bg"));
    const e = u.searchParams.get("e")!;
    expect(await optOut(e, "лош-подпис")).toBe(false);
    expect(await isOptedOut("out@test.bg")).toBe(false);
    expect(await optOut(e, u.searchParams.get("s")!)).toBe(true);
    expect(await isOptedOut("out@test.bg")).toBe(true);
    expect(await sql()`select 1 from email_queue where to_email = 'out@test.bg' and status = 'pending'`).toHaveLength(0);
    expect(await captureCart("out@test.bg", [{ code: "single", qty: 1 }])).toEqual({ ok: true, scheduled: false });
  });

  it("доставка → покана за отзив; отзивът чака одобрение и е един на поръчка", async () => {
    const { createOrder } = await import("@/lib/orders/create");
    const { changeStatus } = await import("@/lib/orders/ops");
    const { orderSchema } = await import("@/lib/validation");
    const { reviewContext, submitReview } = await import("@/lib/marketing/automation");
    const { sql } = await import("@/lib/db/client");
    await sql()`update inventory set stock = 100`;
    const d = orderSchema.parse({
      idempotencyKey: randomUUID(), firstName: "Мария", lastName: "Иванова", phone: "0888111222", email: "maria@test.bg",
      carrier: "econt", deliveryType: "office", officeCode: "1234", officeName: "Младост 1", city: "София",
      payment: "cod", terms: true, adult: true, lines: [{ code: "single", qty: 1 }],
    });
    const r = await createOrder(d, { ip: "127.0.0.1", userAgent: "vitest" });
    const actor = { id: "00000000-0000-0000-0000-000000000000", email: "test" };
    expect(await reviewContext(r.token)).toBeNull(); // още не е доставена
    for (const s of ["confirmed", "processing", "shipped", "delivered"] as const) await changeStatus(r.orderId, s, actor, "тест");
    const q = await sql()`select template, status, send_after from email_queue where order_id = ${r.orderId} and template = 'review_request'`;
    expect(q).toHaveLength(1);
    expect(new Date(q[0].send_after as Date).getTime()).toBeGreaterThan(Date.now() + 4 * 24 * 3600 * 1000);
    expect(await reviewContext(r.token)).toMatchObject({ number: r.number, done: false });
    const base = { token: r.token, rating: 5, title: "Страхотно", body: "Много хубава вечер.", author: "Мария", permission: true };
    expect(await submitReview({ ...base, permission: false })).toMatchObject({ ok: false });
    expect(await submitReview({ ...base, rating: 9 })).toMatchObject({ ok: false });
    expect(await submitReview({ ...base, token: "грешен" })).toMatchObject({ ok: false });
    expect(await submitReview(base)).toEqual({ ok: true });
    const [rev] = await sql()`select status, verified_purchase, permission from reviews where order_id = ${r.orderId}`;
    expect(rev).toMatchObject({ status: "pending", verified_purchase: true, permission: true });
    expect(await submitReview(base)).toMatchObject({ ok: false });
  });
});
