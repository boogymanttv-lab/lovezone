import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TEST_URL, resetDb } from "./setup";

const sent: { to: string; subject: string }[] = [];
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: async (m: { to: string; subject: string }) => { sent.push({ to: m.to, subject: m.subject }); return { data: { id: "t" }, error: null }; } };
  },
}));

describe.skipIf(!TEST_URL)("абонати и опашка", () => {
  beforeAll(async () => {
    await resetDb();
    process.env.RESEND_API_KEY = "re_test";
    process.env.EMAIL_FROM = "LoveZone <test@lovezone.bg>";
    process.env.APP_SECRET = "x".repeat(40);
  });
  beforeEach(() => { sent.length = 0; });

  it("абониране → писмо за потвърждение → потвърждение издава личен код −10%", async () => {
    const { subscribe, confirmSubscription } = await import("@/lib/marketing/subscribers");
    const { sql } = await import("@/lib/db/client");
    expect(await subscribe("Ana@Test.bg", "popup", "1.2.3.4")).toEqual({ ok: true, sent: true });
    expect(sent).toHaveLength(1);
    const [s] = await sql()`select * from subscribers where email = 'ana@test.bg'`;
    expect(s.status).toBe("pending");
    expect(s.consent_ip_hash).not.toContain("1.2.3.4");
    expect(await confirmSubscription("грешен-токен")).toEqual({ status: "invalid" });
  });

  it("пълен кръг с реален токен: код, лимит 1, повторно отваряне връща същия код", async () => {
    const { sql } = await import("@/lib/db/client");
    const { confirmSubscription } = await import("@/lib/marketing/subscribers");
    const { sha256 } = await import("@/lib/security/tokens");
    await sql()`insert into subscribers (email, consent_version, consent_text, confirm_token_hash, confirm_expires_at, unsub_token)
      values ('bo@test.bg', 'sub-v1', 'т', ${sha256("tok123")}, now() + interval '1 day', 'unsub-bo')`;
    const r = await confirmSubscription("tok123");
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    expect(r.code).toMatch(/^LZ[A-Z2-9]{6}$/);
    expect(sent.some((m) => m.to === "bo@test.bg" && m.subject.includes("−10%"))).toBe(true);
    const [d] = await sql()`select * from discount_codes where code = ${r.code}`;
    expect(d.kind).toBe("percent");
    expect(d.value).toBe(10);
    expect(d.usage_limit).toBe(1);
    const again = await confirmSubscription("tok123");
    expect(again.status === "ok" && again.code).toBe(r.code);
    expect(await sql()`select 1 from discount_codes where note = 'Абонамент'`).toHaveLength(1);
    // кодът минава през същата проверка като при поръчка
    const { findDiscount } = await import("@/lib/orders/discounts");
    const found = await findDiscount(sql(), r.code, null);
    expect("rule" in found && found.rule.kind === "percent" && found.rule.value === 10).toBe(true);
  });

  it("изтекъл линк не издава код", async () => {
    const { sql } = await import("@/lib/db/client");
    const { confirmSubscription } = await import("@/lib/marketing/subscribers");
    const { sha256 } = await import("@/lib/security/tokens");
    await sql()`insert into subscribers (email, consent_version, consent_text, confirm_token_hash, confirm_expires_at, unsub_token)
      values ('old@test.bg', 'sub-v1', 'т', ${sha256("oldtok")}, now() - interval '1 hour', 'unsub-old')`;
    expect(await confirmSubscription("oldtok")).toEqual({ status: "expired" });
    expect(await sql()`select 1 from subscribers where email = 'old@test.bg' and status = 'active'`).toHaveLength(0);
  });

  it("опашката праща само на активни; отписаните се прескачат; отписването отменя чакащите", async () => {
    const { sql } = await import("@/lib/db/client");
    const { enqueueEmail, processQueue } = await import("@/lib/email/queue");
    const { unsubscribe } = await import("@/lib/marketing/subscribers");
    const [act] = await sql()`select id from subscribers where email = 'bo@test.bg'`;
    const [pend] = await sql()`select id from subscribers where email = 'ana@test.bg'`;
    await enqueueEmail({ to: "bo@test.bg", subject: "Идея 1", html: "<p>1</p>", template: "weekly", subscriberId: act.id as string });
    await enqueueEmail({ to: "ana@test.bg", subject: "Идея 2", html: "<p>2</p>", template: "weekly", subscriberId: pend.id as string });
    const r = await processQueue();
    expect(r).toMatchObject({ sent: 1, cancelled: 1 });
    expect(sent.map((m) => m.to)).toEqual(["bo@test.bg"]);

    await enqueueEmail({ to: "bo@test.bg", subject: "Идея 3", html: "<p>3</p>", template: "weekly", subscriberId: act.id as string });
    expect(await unsubscribe("unsub-bo")).toBe(true);
    expect(await processQueue()).toMatchObject({ sent: 0 });
    const [q] = await sql()`select status from email_queue where subject = 'Идея 3'`;
    expect(q.status).toBe("cancelled");
    expect(await unsubscribe("няма-такъв")).toBe(false);
  });

  it("повторно абониране на отписан изисква ново потвърждение; активен не получава ново писмо", async () => {
    const { subscribe } = await import("@/lib/marketing/subscribers");
    const { sql } = await import("@/lib/db/client");
    expect(await subscribe("bo@test.bg", "footer", "1.1.1.1")).toEqual({ ok: true, sent: true });
    const [s] = await sql()`select status from subscribers where email = 'bo@test.bg'`;
    expect(s.status).toBe("pending");
    await sql()`update subscribers set status = 'active' where email = 'bo@test.bg'`;
    sent.length = 0;
    expect(await subscribe("bo@test.bg", "footer", "1.1.1.1")).toEqual({ ok: true, sent: false });
    expect(sent).toHaveLength(0);
    expect(await subscribe("лош", "footer", "1.1.1.1")).toMatchObject({ ok: false });
  });
});
