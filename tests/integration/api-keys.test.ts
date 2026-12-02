import { beforeAll, describe, expect, it, vi } from "vitest";
import { TEST_URL, resetDb } from "./setup";

const sent: { to: string }[] = [];
const apiKeys: string[] = [];
vi.mock("resend", () => ({
  Resend: class {
    constructor(key: string) { apiKeys.push(key); }
    emails = { send: async (m: { to: string }) => { sent.push({ to: m.to }); return { data: { id: "t" }, error: null }; } };
  },
}));

describe.skipIf(!TEST_URL)("API ключове от админ панела", () => {
  beforeAll(async () => {
    await resetDb();
    process.env.APP_SECRET = "x".repeat(40);
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    process.env.ADMIN_NOTIFICATION_EMAIL = "vercel@t.bg"; // стойност от Vercel
  });

  it("криптиране: кръгът работи, чужд ключ не разшифрова, в базата няма чист текст", async () => {
    const { encrypt, decrypt } = await import("@/lib/integrations/keys");
    const blob = encrypt("re_tajna_1234567890");
    expect(blob).not.toContain("tajna");
    expect(decrypt(blob)).toBe("re_tajna_1234567890");
    expect(decrypt(blob.slice(0, -4) + "AAAA")).toBeNull();
    process.env.APP_SECRET = "y".repeat(40);
    expect(decrypt(blob)).toBeNull();
    process.env.APP_SECRET = "x".repeat(40);
  });

  it("валидация: непознат ключ, лош формат и празна стойност се отхвърлят", async () => {
    const { saveKey } = await import("@/lib/integrations/keys");
    expect(await saveKey("DATABASE_URL", "postgres://x", null)).toMatchObject({ ok: false });
    expect(await saveKey("NEXT_PUBLIC_GA4_ID", "G-X'});alert(1)//", null)).toMatchObject({ ok: false });
    expect(await saveKey("RESEND_API_KEY", "   ", null)).toMatchObject({ ok: false });
    expect(await saveKey("EMAIL_FROM", "не-е-имейл", null)).toMatchObject({ ok: false });
  });

  it("записаният ключ влиза в process.env, праща се през него и се трие чисто; Vercel стойността се връща", async () => {
    const { saveKey, deleteKey, keyStatuses } = await import("@/lib/integrations/keys");
    const { sql } = await import("@/lib/db/client");
    const { sendEmail, emailConfigured } = await import("@/lib/email/send");
    expect(emailConfigured()).toBe(false);
    expect(await saveKey("RESEND_API_KEY", "re_abcdefghij1234", null)).toEqual({ ok: true });
    expect(await saveKey("EMAIL_FROM", "LoveZone <hello@lovezonebg.com>", null)).toEqual({ ok: true });
    const [row] = await sql()`select value_enc from integration_keys where name = 'RESEND_API_KEY'`;
    expect(row.value_enc).not.toContain("re_abcdefghij1234");
    expect(emailConfigured()).toBe(true);
    expect(await sendEmail({ to: "k@t.bg", subject: "т", html: "<p>т</p>", template: "x" })).toBe(true);
    expect(apiKeys.at(-1)).toBe("re_abcdefghij1234");

    const st = await keyStatuses();
    expect(st.RESEND_API_KEY).toEqual({ set: true, source: "panel", preview: "•••• 1234" }); // без пълната тайна
    expect(JSON.stringify(st)).not.toContain("re_abcdefghij");
    expect(st.EMAIL_FROM.preview).toBe("LoveZone <hello@lovezonebg.com>"); // не-тайните се виждат
    expect(st.ADMIN_NOTIFICATION_EMAIL.source).toBe("vercel");

    // панелът печели над Vercel; след изтриване се връща Vercel стойността
    await saveKey("ADMIN_NOTIFICATION_EMAIL", "panel@t.bg", null);
    expect(process.env.ADMIN_NOTIFICATION_EMAIL).toBe("panel@t.bg");
    await deleteKey("ADMIN_NOTIFICATION_EMAIL");
    expect(process.env.ADMIN_NOTIFICATION_EMAIL).toBe("vercel@t.bg");
    await deleteKey("RESEND_API_KEY");
    expect(process.env.RESEND_API_KEY).toBeUndefined();
    expect(emailConfigured()).toBe(false);
  });

  it("идентификаторите за статистика се четат по време на работа", async () => {
    const { saveKey } = await import("@/lib/integrations/keys");
    const { analyticsIds } = await import("@/lib/analytics/config");
    expect(analyticsIds().ga4).toBe("");
    await saveKey("NEXT_PUBLIC_GA4_ID", "G-ABC123DEF4", null);
    await saveKey("NEXT_PUBLIC_META_PIXEL_ID", "1234567890", null);
    expect(analyticsIds()).toMatchObject({ ga4: "G-ABC123DEF4", pixel: "1234567890" });
  });

  it("таблицата е защитена (RLS, без достъп за anon/authenticated)", async () => {
    const { sql } = await import("@/lib/db/client");
    const [t] = await sql()`select relrowsecurity from pg_class where relname = 'integration_keys'`;
    expect(t.relrowsecurity).toBe(true);
  });
});
