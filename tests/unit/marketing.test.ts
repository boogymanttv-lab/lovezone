import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { AUTOMATION_DDL, MARKETING_DDL } from "@/lib/marketing/schema";
import { isEmail, normalizeEmail } from "@/lib/marketing/subscribers";
import { marketingEmail, subscribeWelcomeEmail } from "@/lib/email/marketing";

const ctx = { siteUrl: "https://x.bg", companyLine: "Фирма", contactLine: "a@b.bg" };

describe("абонати", () => {
  it("SQL за автоматичното създаване е същият като в миграцията", () => {
    expect(MARKETING_DDL).toBe(readFileSync("supabase/migrations/0005_marketing.sql", "utf8"));
  });
  it("SQL за автоматизациите е същият като в миграцията", () => {
    expect(AUTOMATION_DDL).toBe(readFileSync("supabase/migrations/0006_automation.sql", "utf8"));
  });
  it("SQL за кампаниите е същият като в миграцията", async () => {
    const { CAMPAIGNS_DDL } = await import("@/lib/marketing/schema");
    expect(CAMPAIGNS_DDL).toBe(readFileSync("supabase/migrations/0008_campaigns.sql", "utf8"));
  });
  it("SQL за ключовете е същият като в миграцията", async () => {
    const { KEYS_DDL } = await import("@/lib/integrations/keys");
    expect(KEYS_DDL).toBe(readFileSync("supabase/migrations/0009_integration_keys.sql", "utf8"));
  });
  it("SQL за акаунтите е същият като в миграцията", async () => {
    const { ACCOUNTS_DDL } = await import("@/lib/account/schema");
    expect(ACCOUNTS_DDL).toBe(readFileSync("supabase/migrations/0007_accounts.sql", "utf8"));
  });
  it("SQL за каталога е същият като в миграцията", async () => {
    const { CATALOG_DDL } = await import("@/lib/catalog/schema");
    expect(CATALOG_DDL).toBe(readFileSync("supabase/migrations/0010_catalog.sql", "utf8"));
  });
  it("проверка на имейл", () => {
    expect(normalizeEmail("  Ivan@Mail.BG ")).toBe("ivan@mail.bg");
    expect(isEmail("a@b.bg")).toBe(true);
    for (const bad of ["", "a@b", "a b@c.bg", "@x.bg", "a@@x.bg"]) expect(isEmail(bad)).toBe(false);
  });
  it("писмата за абонати имат връзка за отписване и дискретна тема", () => {
    const w = subscribeWelcomeEmail(ctx, { code: "LZABC234", percent: 10, endsAt: new Date("2030-01-10"), unsubscribeUrl: "https://x.bg/otpisvane?t=u1" });
    expect(w.html).toContain("LZABC234");
    expect(w.html).toContain("https://x.bg/otpisvane?t=u1");
    const m = marketingEmail(ctx, { subject: "Идея", title: "<b>x</b>", bodyHtml: "<p>t</p>", unsubscribeUrl: "https://x.bg/otpisvane?t=u2" });
    expect(m.html).toContain("https://x.bg/otpisvane?t=u2");
    expect(m.html).not.toContain("<b>x</b>"); // заглавието е екранирано
  });
});
