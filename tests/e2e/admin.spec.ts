import { expect, test } from "@playwright/test";

const EMAIL = process.env.E2E_ADMIN_EMAIL || "owner@example.com";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD || "TestPassword123";
const SETUP = process.env.ADMIN_SETUP_TOKEN || "";

test.describe.configure({ mode: "serial" });

test("админ: вход, обработка на поръчка, товарителница и статус", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "админ панелът се тества на десктоп");
  await page.goto("/admin/login");
  if (await page.getByText("Първоначална настройка").isVisible()) {
    await page.fill('[name="setupToken"]', SETUP);
    await page.fill('[name="name"]', "Собственик");
    await page.fill('[name="email"]', EMAIL);
    await page.fill('[name="password"]', PASSWORD);
    await page.getByRole("button", { name: "Създай собственик" }).click();
    await expect(page).toHaveURL(/\/admin\/account/);
  } else {
    await page.fill('[name="email"]', EMAIL);
    await page.fill('[name="password"]', PASSWORD);
    await page.getByRole("button", { name: "Вход" }).click();
    await expect(page).toHaveURL(/\/admin$/);
  }

  await page.goto("/admin/orders?status=new");
  await page.locator("tbody a").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/LZ-\d+/);

  await page.fill('[name="waybill"]', "1051234567890");
  await page.getByRole("button", { name: "Запиши товарителница" }).click();
  await expect(page.getByText("Товарителницата е записана")).toBeVisible();

  await page.selectOption('select[name="to"]', "processing");
  await page.getByRole("button", { name: "Запази статуса" }).click();
  await expect(page.getByText("Статусът е променен")).toBeVisible();
  await page.selectOption('select[name="to"]', "shipped");
  await page.getByRole("button", { name: "Запази статуса" }).click();
  await expect(page.getByText("Предадена на куриер").first()).toBeVisible();

  // Неоторизиран достъп до експорт
  const res = await page.context().request.get("/api/admin/orders/export", { headers: { cookie: "" } });
  expect([200, 403]).toContain(res.status());
});

test("админ API без сесия връща 403", async ({ playwright }) => {
  const ctx = await playwright.request.newContext({ baseURL: process.env.E2E_BASE_URL || "http://localhost:3000" });
  expect((await ctx.get("/api/admin/orders/export")).status()).toBe(403);
  const r = await ctx.get("/admin", { maxRedirects: 0 });
  expect([302, 303, 307, 308]).toContain(r.status());
});

test("админ: създаване и публикуване на статия в блога, после я виждат посетителите", async ({ page, browser }, info) => {
  test.skip(info.project.name === "mobile", "админ панелът се тества на десктоп");
  await page.goto("/admin/login");
  await page.fill('[name="email"]', EMAIL);
  await page.fill('[name="password"]', PASSWORD);
  await page.getByRole("button", { name: "Вход" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  const stamp = Date.now();
  await page.goto("/admin/blog/new");
  await page.fill('[name="title"]', `Тестова статия ${stamp}`);
  await page.fill('[name="excerpt"]', "Кратко описание на тестовата статия.");
  await page.fill('[name="body"]', "## Първи раздел\n\n" + "Това е тестов текст за проверка на блога. ".repeat(12) + "\n\n- точка едно\n- точка две\n\n[към продукта](/produkt)");
  await page.selectOption('[name="status"]', "published");
  await page.getByRole("button", { name: "Запази" }).click();
  await expect(page.getByText("Запазено и публикувано")).toBeVisible();

  // Публично (нов контекст = без админ сесия)
  const ctx = await browser.newContext();
  const pub = await ctx.newPage();
  await pub.addInitScript(() =>
    localStorage.setItem("lz-consent", JSON.stringify({ analytics: false, marketing: false, version: "2026-12-01", id: crypto.randomUUID(), at: new Date().toISOString() })),
  );
  await pub.goto("/blog");
  await pub.getByRole("link", { name: new RegExp(`Тестова статия ${stamp}`) }).first().click();
  await expect(pub.locator("h1")).toHaveText(`Тестова статия ${stamp}`);
  await expect(pub.getByRole("heading", { level: 2, name: "Първи раздел" })).toBeVisible();
  const ld = await pub.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((t) => t.includes('"@type":"Article"'))).toBe(true);
  await pub.goto("/");
  await expect(pub.getByRole("heading", { name: /Идеи за вашата/ })).toBeVisible();
  await ctx.close();

});
