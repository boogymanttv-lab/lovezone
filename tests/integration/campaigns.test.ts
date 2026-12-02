import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TEST_URL, resetDb } from "./setup";

const sent: { to: string; subject: string; html: string }[] = [];
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: async (m: { to: string; subject: string; html: string }) => { sent.push({ to: m.to, subject: m.subject, html: m.html }); return { data: { id: "t" }, error: null }; } };
  },
}));

describe.skipIf(!TEST_URL)("кампании и седмичен имейл", () => {
  beforeAll(async () => {
    await resetDb();
    process.env.RESEND_API_KEY = "re_test";
    process.env.EMAIL_FROM = "LoveZone <test@lovezone.bg>";
    process.env.APP_SECRET = "x".repeat(40);
    const { sql } = await import("@/lib/db/client");
    for (const [e, s] of [["a@t.bg", "active"], ["b@t.bg", "active"], ["p@t.bg", "pending"], ["u@t.bg", "unsubscribed"]])
      await sql()`insert into subscribers (email, status, consent_version, consent_text, unsub_token) values (${e}, ${s}, 'v', 't', ${"tok-" + e})`;
  });
  beforeEach(() => { sent.length = 0; });

  it("текстът се екранира, адресът на бутона е само https или път", async () => {
    const { bodyToHtml, safeCtaUrl } = await import("@/lib/marketing/campaigns");
    const h = bodyToHtml("Ред <script>x</script>\nвтори\n\nНов абзац");
    expect(h).not.toContain("<script>");
    expect(h.match(/<p /g)).toHaveLength(2);
    expect(h).toContain("<br>");
    expect(safeCtaUrl("javascript:alert(1)")).not.toContain("javascript");
    expect(safeCtaUrl("/produkt")).toMatch(/\/produkt$/);
    expect(safeCtaUrl("https://x.bg/a")).toBe("https://x.bg/a");
  });

  it("ISO седмица в София", async () => {
    const { sofiaWeek } = await import("@/lib/marketing/campaigns");
    expect(sofiaWeek(new Date("2026-12-04T10:00:00Z"))).toEqual({ key: "2026-W49", weekday: 5, hour: 12 });
    expect(sofiaWeek(new Date("2026-12-31T22:30:00Z"))).toMatchObject({ key: "2026-W53", weekday: 5 }); // 1 януари 2027 е петък — още ISO седмица 53 на 2026
  });

  it("кампания → само активни абонати, с лична връзка за отписване; повторно пускане не дублира", async () => {
    const { enqueueCampaign } = await import("@/lib/marketing/campaigns");
    const { processQueue } = await import("@/lib/email/queue");
    const { sql } = await import("@/lib/db/client");
    const [c] = await sql()`insert into campaigns (name, subject, title, body, cta_label, cta_url) values ('т', 'Тема', 'Заглавие', 'Текст', 'Виж', '/produkt') returning id`;
    expect(await enqueueCampaign(c.id as string)).toBe(2);
    expect(await enqueueCampaign(c.id as string)).toBe(0);
    // един от абонатите се отписва преди изпращането
    await sql()`update subscribers set status = 'unsubscribed' where email = 'b@t.bg'`;
    await processQueue();
    expect(sent.map((m) => m.to)).toEqual(["a@t.bg"]);
    expect(sent[0].html).toContain("otpisvane?t=tok-a@t.bg");
    const [k] = await sql()`select status, queued_count from campaigns where id = ${c.id as string}`;
    expect(k).toMatchObject({ status: "sent", queued_count: 2 });
    await sql()`update subscribers set status = 'active' where email = 'b@t.bg'`;
  });

  it("седмичният имейл: само в избрания ден и час, веднъж на седмица", async () => {
    const { runScheduledCampaigns } = await import("@/lib/marketing/campaigns");
    const { sql } = await import("@/lib/db/client");
    const w = { enabled: true, weekday: 5, hour: 8, subject: "Седмично", title: "З", body: "Т", ctaLabel: "", ctaUrl: "" };
    await sql()`update site_settings set value = ${sql().json(w)} where key = 'weekly'`;
    const { getStore } = await import("@/lib/content/store");
    void getStore;
    expect(await runScheduledCampaigns(new Date("2026-12-03T12:00:00Z"))).toEqual({ scheduled: 0, weekly: 0 }); // четвъртък
    expect(await runScheduledCampaigns(new Date("2026-12-04T04:00:00Z"))).toEqual({ scheduled: 0, weekly: 0 }); // петък 06:00 София — рано
    expect(await runScheduledCampaigns(new Date("2026-12-04T07:00:00Z"))).toEqual({ scheduled: 0, weekly: 1 });
    expect(await runScheduledCampaigns(new Date("2026-12-04T15:00:00Z"))).toEqual({ scheduled: 0, weekly: 0 }); // същата седмица
    expect(await runScheduledCampaigns(new Date("2026-12-11T07:00:00Z"))).toEqual({ scheduled: 0, weekly: 1 }); // следващата
    const rows = await sql()`select week_key from campaigns where kind = 'weekly' order by week_key`;
    expect(rows.map((r) => r.week_key)).toEqual(["2026-W49", "2026-W50"]);
  });

  it("насрочена кампания тръгва, когато дойде времето", async () => {
    const { runScheduledCampaigns } = await import("@/lib/marketing/campaigns");
    const { sql } = await import("@/lib/db/client");
    await sql()`update site_settings set value = jsonb_set(value, '{enabled}', 'false') where key = 'weekly'`;
    const [c] = await sql()`insert into campaigns (name, subject, title, body, status, send_at) values ('н', 'Т', 'З', 'Т', 'scheduled', now() + interval '1 hour') returning id`;
    expect((await runScheduledCampaigns(new Date())).scheduled).toBe(0);
    expect((await runScheduledCampaigns(new Date(Date.now() + 2 * 3600 * 1000))).scheduled).toBe(1);
    expect((await sql()`select status from campaigns where id = ${c.id as string}`)[0].status).toBe("sent");
  });
});
