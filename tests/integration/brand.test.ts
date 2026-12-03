import { beforeAll, describe, expect, it } from "vitest";
import { TEST_URL, resetDb } from "./setup";

describe.skipIf(!TEST_URL)("лого от настройките", () => {
  beforeAll(async () => {
    await resetDb();
  });

  it("по подразбиране няма лого; запазеното лого се зарежда в настройките и в Organization", async () => {
    const { loadSettings } = await import("@/lib/content/store");
    const { sql } = await import("@/lib/db/client");
    const { organizationLd } = await import("@/lib/seo");
    const before = await loadSettings();
    expect(before.brand).toEqual({ logoUrl: "", logoHeight: 40, faviconUrl: "", snow: true });
    expect(before.footer).toEqual({ copyright: "Copyright Reserved by LoveZone", creditName: "", creditUrl: "" });
    const db = sql();
    await db`insert into site_settings (key, value) values ('brand', ${db.json({ logoUrl: "/media/abc123.webp", logoHeight: 52 } as never)}) on conflict (key) do update set value = excluded.value`;
    const after = await loadSettings();
    expect(after.brand).toMatchObject({ logoUrl: "/media/abc123.webp", logoHeight: 52, faviconUrl: "" });
    expect(organizationLd(after).logo).toContain("/media/abc123.webp");
  });
});
