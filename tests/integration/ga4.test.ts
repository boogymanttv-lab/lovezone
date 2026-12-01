import { randomUUID } from "crypto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import postgres from "postgres";
import { resetDb, TEST_URL } from "./setup";

const run = TEST_URL ? describe : describe.skip;

run("GA4 резервен запис на покупки", () => {
  let createOrder: typeof import("@/lib/orders/create").createOrder;
  let orderSchema: typeof import("@/lib/validation").orderSchema;
  let runGa4Backup: typeof import("@/lib/analytics/ga4").runGa4Backup;
  let db: postgres.Sql;
  const ctx = { ip: "127.0.0.1", userAgent: "vitest" };

  beforeAll(async () => {
    vi.stubEnv("NEXT_PUBLIC_GA4_ID", "G-TEST123456");
    vi.stubEnv("GA4_API_SECRET", "secret");
    await resetDb();
    ({ createOrder } = await import("@/lib/orders/create"));
    ({ orderSchema } = await import("@/lib/validation"));
    ({ runGa4Backup } = await import("@/lib/analytics/ga4"));
    db = postgres(TEST_URL!, { max: 2 });
  });
  afterEach(() => vi.restoreAllMocks());

  const input = (over: Record<string, unknown> = {}) =>
    orderSchema.parse({
      idempotencyKey: randomUUID(), firstName: "Иван", lastName: "Петров", phone: "0888123456", email: "ivan@example.com",
      carrier: "econt", deliveryType: "office", officeCode: "1234", officeName: "Младост 1", city: "София",
      payment: "cod", terms: true, adult: true, lines: [{ code: "single", qty: 1 }], ...over,
    });

  const age = (number: string, minutes: number) => db`update orders set created_at = now() - make_interval(mins => ${minutes}) where number = ${number}`;

  it("праща само поръчки със съгласие, без браузърно purchase, по-стари от 30 мин; еднократно", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    const withConsent = await createOrder(input({ consent: { analytics: true, marketing: false }, attribution: { ga_client_id: "1234567890.1700000000" } }), ctx);
    const noConsent = await createOrder(input(), ctx);
    const fresh = await createOrder(input({ consent: { analytics: true, marketing: false }, attribution: { ga_client_id: "1111111111.1700000000" } }), ctx);
    const tracked = await createOrder(input({ consent: { analytics: true, marketing: false }, attribution: { ga_client_id: "2222222222.1700000000" } }), ctx);
    await age(withConsent.number, 120);
    await age(noConsent.number, 120);
    await age(tracked.number, 120);
    await db`update orders set purchase_tracked_at = now() where number = ${tracked.number}`;

    const r1 = await runGa4Backup();
    expect(r1).toEqual({ checked: 1, sent: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("measurement_id=G-TEST123456");
    expect(String(url)).toContain("api_secret=secret");
    const body = JSON.parse((init as RequestInit).body as string);
    expect(body.client_id).toBe("1234567890.1700000000");
    expect(body.events[0].name).toBe("purchase");
    expect(body.events[0].params.transaction_id).toBe(withConsent.number);
    expect(body.events[0].params.currency).toBe("EUR");
    expect(body.events[0].params.value).toBe(33.4);
    expect(body.events[0].params.items[0].item_id).toBeTruthy();

    // втори пуск: нищо за изпращане (ledger)
    expect(await runGa4Backup()).toEqual({ checked: 0, sent: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    void fresh;
  });

  it("при грешка от Google записът се връща за повторен опит и се логва", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("err", { status: 500 })));
    const o = await createOrder(input({ consent: { analytics: true, marketing: false }, attribution: { ga_client_id: "3333333333.1700000000" } }), ctx);
    await age(o.number, 120);
    expect((await runGa4Backup()).sent).toBe(0);
    const [row] = await db`select ga4_sent_at from orders where number = ${o.number}`;
    expect(row.ga4_sent_at).toBeNull();
    const errs = await db`select * from integration_errors where integration = 'ga4'`;
    expect(errs.length).toBeGreaterThan(0);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    expect((await runGa4Backup()).sent).toBe(1);
  });
});
