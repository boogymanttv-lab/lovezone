import { afterEach, describe, expect, it, vi } from "vitest";

// Идентификаторите влизат в адрес на скрипт — невалидните трябва да се изключват
async function load(env: Record<string, string>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import("@/lib/analytics/config");
}
afterEach(() => vi.unstubAllEnvs());

describe("analytics config", () => {
  it("приема валидни ID", async () => {
    const c = await load({ NEXT_PUBLIC_GA4_ID: "G-ABC123DEF4", NEXT_PUBLIC_GOOGLE_ADS_ID: "AW-123456789", NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL: "AbC-dEf_123", NEXT_PUBLIC_META_PIXEL_ID: "1234567890123" });
    expect(c.GA4_ID).toBe("G-ABC123DEF4");
    expect(c.ADS_ID).toBe("AW-123456789");
    expect(c.ADS_PURCHASE_LABEL).toBe("AbC-dEf_123");
    expect(c.PIXEL_ID).toBe("1234567890123");
  });
  it("изключва невалидни и опасни стойности", async () => {
    const c = await load({ NEXT_PUBLIC_GA4_ID: "G-X'});alert(1)//", NEXT_PUBLIC_GOOGLE_ADS_ID: "UA-1", NEXT_PUBLIC_META_PIXEL_ID: "abc" });
    expect(c.GA4_ID).toBe("");
    expect(c.ADS_ID).toBe("");
    expect(c.PIXEL_ID).toBe("");
  });
  it("празно = изключено", async () => {
    const c = await load({ NEXT_PUBLIC_GA4_ID: "" });
    expect(c.GA4_ID).toBe("");
  });
});
