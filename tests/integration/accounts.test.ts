import { randomUUID } from "crypto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TEST_URL, resetDb } from "./setup";

const sent: { to: string; html: string }[] = [];
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: async (m: { to: string; html: string }) => { sent.push({ to: m.to, html: m.html }); return { data: { id: "t" }, error: null }; } };
  },
}));
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string) => jar.set(k, v), delete: (k: string) => jar.delete(k) }),
  headers: async () => new Headers(),
}));

describe.skipIf(!TEST_URL)("клиентски акаунти", () => {
  beforeAll(async () => {
    await resetDb();
    process.env.RESEND_API_KEY = "re_test";
    process.env.EMAIL_FROM = "LoveZone <test@lovezone.bg>";
    process.env.APP_SECRET = "x".repeat(40);
  });
  beforeEach(() => { sent.length = 0; });

  const tokenFrom = (html: string) => /vlizane\?t=([\w-]+)/.exec(html)![1];

  it("линк по имейл: еднократен, създава акаунт, сесия работи; невалиден имейл се отхвърля", async () => {
    const A = await import("@/lib/account");
    expect(await A.requestLogin("лошо")).toMatchObject({ ok: false });
    expect(await A.requestLogin("Kli@Test.bg")).toEqual({ ok: true });
    expect(sent).toHaveLength(1);
    const t = tokenFrom(sent[0].html);
    expect(await A.consumeLink("грешен")).toBeNull();
    const session = await A.consumeLink(t);
    expect(session).toBeTruthy();
    expect(await A.consumeLink(t)).toBeNull(); // само веднъж
    await A.setSessionCookie(session!);
    const acc = await A.currentAccount();
    expect(acc?.email).toBe("kli@test.bg");
    await A.logout();
    expect(await A.currentAccount()).toBeNull();
  });

  it("най-много 5 линка на час за един имейл", async () => {
    const A = await import("@/lib/account");
    for (let i = 0; i < 8; i++) await A.requestLogin("spam@test.bg");
    expect(sent.filter((m) => m.to === "spam@test.bg")).toHaveLength(5);
  });

  it("изтекъл линк не работи", async () => {
    const A = await import("@/lib/account");
    const { sql } = await import("@/lib/db/client");
    await A.requestLogin("old@test.bg");
    await sql()`update account_links set expires_at = now() - interval '1 minute' where email = 'old@test.bg'`;
    expect(await A.consumeLink(tokenFrom(sent[0].html))).toBeNull();
  });

  it("адреси: дубликат се пропуска, лимит 10, чужд адрес не се трие; поръчките са по имейл", async () => {
    const A = await import("@/lib/account");
    const { sql } = await import("@/lib/db/client");
    const { createOrder } = await import("@/lib/orders/create");
    const { orderSchema } = await import("@/lib/validation");
    await A.requestLogin("ad@test.bg");
    await A.setSessionCookie((await A.consumeLink(tokenFrom(sent[0].html)))!);
    const me = (await A.currentAccount())!;
    const addr = { carrier: "econt" as const, deliveryType: "office" as const, officeCode: "1234", officeName: "Младост 1", city: "София", postcode: "", address: "", addressNote: "" };
    expect(await A.addAddress(me.id, addr)).toBe(true);
    expect(await A.addAddress(me.id, addr)).toBe(true);
    expect(await A.listAddresses(me.id)).toHaveLength(1);
    expect(await A.addAddress(me.id, { ...addr, officeName: "" })).toBe(false);
    for (let i = 0; i < 12; i++) await A.addAddress(me.id, { ...addr, officeCode: String(i), officeName: "Офис " + i });
    expect(await A.listAddresses(me.id)).toHaveLength(10);
    await A.removeAddress(randomUUID(), (await A.listAddresses(me.id))[0].id); // чужд акаунт
    expect(await A.listAddresses(me.id)).toHaveLength(10);

    await sql()`update inventory set stock = 100`;
    const d = orderSchema.parse({
      idempotencyKey: randomUUID(), firstName: "Ади", lastName: "Тестов", phone: "0888333444", email: "AD@test.bg",
      carrier: "econt", deliveryType: "office", officeCode: "1234", officeName: "Младост 1", city: "София",
      payment: "cod", terms: true, adult: true, lines: [{ code: "single", qty: 2 }],
    });
    await createOrder(d, { ip: "127.0.0.1", userAgent: "vitest" });
    const orders = await A.listOrders("ad@test.bg");
    expect(orders).toHaveLength(1);
    expect(orders[0].items[0]).toMatchObject({ code: "single", quantity: 2 });
    expect(orders[0].trackToken).toHaveLength(32);
    expect(await A.listOrders("друг@test.bg")).toHaveLength(0);

    // изтриване: акаунт, адреси, абонамент — да; поръчките остават
    await A.saveProfile(me.id, { firstName: "Ади", lastName: "Т", phone: "0888" });
    await A.deleteAccount(me);
    expect(await sql()`select 1 from accounts where email = 'ad@test.bg'`).toHaveLength(0);
    expect(await sql()`select 1 from account_addresses`).toHaveLength(0);
    expect(await A.currentAccount()).toBeNull();
    expect(await sql()`select 1 from orders where lower(customer->>'email') = 'ad@test.bg'`).toHaveLength(1);
  });
});
