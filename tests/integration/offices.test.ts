import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TEST_URL, resetDb } from "./setup";

describe.skipIf(!TEST_URL)("офиси на куриери", () => {
  beforeAll(async () => {
    await resetDb();
    delete process.env.ECONT_USERNAME;
    delete process.env.ECONT_PASSWORD;
  });
  afterEach(() => vi.unstubAllGlobals());

  it("Еконт: тегли офисите без акаунт и без Authorization хедър", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          offices: [
            { code: "1001", name: "София Център", isAPS: false, address: { city: { name: "София", postCode: "1000" }, fullAddress: "ул. Витоша 1" } },
            { code: "2002", name: "Еконтомат Варна", isAPS: true, address: { city: { name: "Варна", postCode: "9000" }, fullAddress: "бул. Сливница 5" } },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { syncOffices, searchOffices } = await import("@/lib/shipping");
    expect(await syncOffices("econt")).toBe(2);
    const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
    const r = await searchOffices("econt", "варна");
    expect(r.available).toBe(true);
    expect(r.offices[0]).toMatchObject({ code: "2002", kind: "apm", city: "Варна" });
    // старият тестов офис е заменен
    expect((await searchOffices("econt", "младост")).offices).toHaveLength(0);
  });

  it("Спиди: без акаунт отказва ясно", async () => {
    delete process.env.SPEEDY_USERNAME;
    const { syncOffices } = await import("@/lib/shipping");
    await expect(syncOffices("speedy")).rejects.toThrow(/акаунт/);
  });
});
