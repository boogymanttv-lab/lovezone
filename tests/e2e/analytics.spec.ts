import { expect, test, type Page } from "@playwright/test";

// Изисква билд с ТЕСТОВИ идентификатори (NEXT_PUBLIC_* се вграждат при билд):
//   NEXT_PUBLIC_GA4_ID=G-TEST123456 NEXT_PUBLIC_GOOGLE_ADS_ID=AW-123456789 NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL=TestLabel123 NEXT_PUBLIC_META_PIXEL_ID=1234567890123
// и E2E_ANALYTICS=1. Външните скриптове се подменят с празни — тества се НАШИЯТ код, не този на Google/Meta.
test.skip(!process.env.E2E_ANALYTICS, "нужен е билд с тестови ID и E2E_ANALYTICS=1");
test.describe.configure({ mode: "serial" });

const GA = "G-TEST123456";
const ADS = "AW-123456789";

async function stubVendors(page: Page) {
  const seen: string[] = [];
  await page.route(/googletagmanager\.com|connect\.facebook\.net|google-analytics\.com|doubleclick\.net|googleadservices\.com|facebook\.com\/tr/, async (route) => {
    seen.push(route.request().url());
    await route.fulfill({ status: 200, contentType: "application/javascript", body: "" });
  });
  return seen;
}

type Cmd = unknown[];
const dl = (page: Page) => page.evaluate(() => Array.from(window.dataLayer as unknown as ArrayLike<unknown>).map((a) => Array.from(a as ArrayLike<unknown>)) as unknown[][]);

test("без съгласие: нищо външно не се зарежда и не се пращат събития", async ({ page }) => {
  const seen = await stubVendors(page);
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "Бисквитки" })).toBeVisible();
  await page.waitForTimeout(800);
  await page.goto("/produkt");
  await page.waitForTimeout(400);
  expect(seen).toEqual([]);
  const cmds = (await dl(page)) as Cmd[];
  expect(cmds.some((c) => c[0] === "config" || c[0] === "event")).toBe(false);
  // Consent Mode по подразбиране е „denied“
  const def = cmds.find((c) => c[0] === "consent" && c[1] === "default")![2] as Record<string, string>;
  expect(def).toMatchObject({ ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
});

test("отказ от незадължителните: пак нищо не се зарежда", async ({ page }) => {
  const seen = await stubVendors(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Отказвам незадължителните" }).click();
  await page.goto("/produkt");
  await page.waitForTimeout(600);
  expect(seen).toEqual([]);
});

test("само аналитични: gtag за GA4 без Ads и без Pixel; page_view при навигация", async ({ page }, info) => {
  const seen = await stubVendors(page);
  await page.goto("/");
  await page.getByRole("dialog", { name: "Бисквитки" }).getByRole("button", { name: "Настройки" }).click();
  await page.getByLabel(/Аналитични/).check();
  await page.getByRole("button", { name: "Запази избора" }).click();
  await page.waitForTimeout(500);
  expect(seen.some((u) => u.includes(`googletagmanager.com/gtag/js?id=${GA}`))).toBe(true);
  expect(seen.some((u) => u.includes("fbevents.js"))).toBe(false);
  let cmds = await dl(page);
  expect(cmds.some((c) => c[0] === "config" && c[1] === GA)).toBe(true);
  expect(cmds.some((c) => c[0] === "config" && c[1] === ADS)).toBe(false);
  expect(cmds.filter((c) => c[0] === "event" && c[1] === "page_view").length).toBe(1);

  // клиентска навигация (без презареждане) — както я прави посетител
  if (info.project.name === "mobile") {
    await page.getByRole("button", { name: "Отвори менюто" }).click();
    await page.getByRole("dialog", { name: "Меню" }).getByRole("link", { name: "Как работи" }).click();
  } else {
    await page.getByRole("navigation", { name: "Основна навигация" }).getByRole("link", { name: "Как работи" }).click();
  }
  await expect(page).toHaveURL(/\/kak-raboti$/);
  await page.waitForTimeout(500);
  cmds = await dl(page);
  const views = cmds.filter((c) => c[0] === "event" && c[1] === "page_view");
  expect(views.length).toBeGreaterThanOrEqual(2);
  expect((views.at(-1)![2] as Record<string, string>).page_path).toBe("/kak-raboti");
});

test("всички съгласия: поръчка → purchase към GA4 и конверсия към Ads с Enhanced Conversions; без GTM", async ({ page }) => {
  const seen = await stubVendors(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Приемам всички" }).click();
  await page.waitForTimeout(500);
  expect(seen.some((u) => u.includes("gtm.js") || u.includes("GTM-"))).toBe(false);
  expect(seen.some((u) => u.includes("fbevents.js"))).toBe(true);

  // количка чрез localStorage (както при реален клиент), после поръчка
  await page.addInitScript(() => localStorage.setItem("lz-cart-v2", JSON.stringify({ state: { lines: [{ code: "single", qty: 1 }], selected: "single" }, version: 0 })));
  await page.goto("/porachka");
  await page.fill('[name="firstName"]', "Тест");
  await page.fill('[name="lastName"]', "Клиент");
  await page.fill('[name="phone"]', "0888 555 444");
  await page.fill('[name="email"]', "test@example.com");
  await page.getByRole("combobox").fill("соф");
  await page.getByRole("option").first().click();
  await page.check('[name="terms"]');
  await page.check('[name="adult"]');
  await page.getByRole("button", { name: /Поръчка със задължение за плащане/ }).click();
  await expect(page).toHaveURL(/\/porachka\/uspeshna\?t=/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Поръчката е приета");
  await page.waitForTimeout(1200);

  const cmds = await dl(page);
  const purchase = cmds.find((c) => c[0] === "event" && c[1] === "purchase");
  expect(purchase, "GA4 purchase").toBeTruthy();
  const p = purchase![2] as Record<string, unknown>;
  expect(p.send_to).toBe(GA);
  expect(p.currency).toBe("EUR");
  expect(p.transaction_id).toMatch(/^LZ-\d+$/);
  expect(p.value).toBe(33.4);

  const conv = cmds.find((c) => c[0] === "event" && c[1] === "conversion");
  expect(conv, "Google Ads конверсия").toBeTruthy();
  const cv = conv![2] as Record<string, unknown>;
  expect(cv.send_to).toBe(`${ADS}/TestLabel123`);
  expect(cv.transaction_id).toBe(p.transaction_id);

  const ud = cmds.find((c) => c[0] === "set" && c[1] === "user_data");
  expect(ud, "Enhanced Conversions user_data").toBeTruthy();
  const u = ud![2] as { email: string; phone_number: string; address: { first_name: string; country: string } };
  expect(u.email).toBe("test@example.com");
  expect(u.phone_number).toBe("+359888555444");
  expect(u.address.country).toBe("BG");

  // ledger: презареждане не праща второ purchase
  await page.reload();
  await page.waitForTimeout(1000);
  const again = await dl(page);
  expect(again.filter((c) => c[0] === "event" && c[1] === "purchase").length).toBe(0);
});

test("с аналитично, но без рекламно съгласие: няма Ads конверсия и няма user_data", async ({ page }) => {
  await stubVendors(page);
  await page.goto("/");
  await page.getByRole("dialog", { name: "Бисквитки" }).getByRole("button", { name: "Настройки" }).click();
  await page.getByLabel(/Аналитични/).check();
  await page.getByRole("button", { name: "Запази избора" }).click();
  await page.addInitScript(() => localStorage.setItem("lz-cart-v2", JSON.stringify({ state: { lines: [{ code: "single", qty: 1 }], selected: "single" }, version: 0 })));
  await page.goto("/porachka");
  await page.fill('[name="firstName"]', "Тест");
  await page.fill('[name="lastName"]', "Клиент");
  await page.fill('[name="phone"]', "0888 555 444");
  await page.getByRole("combobox").fill("соф");
  await page.getByRole("option").first().click();
  await page.check('[name="terms"]');
  await page.check('[name="adult"]');
  await page.getByRole("button", { name: /Поръчка със задължение за плащане/ }).click();
  await expect(page).toHaveURL(/\/porachka\/uspeshna\?t=/);
  await page.waitForTimeout(1200);
  const cmds = await dl(page);
  expect(cmds.some((c) => c[0] === "event" && c[1] === "purchase")).toBe(true);
  expect(cmds.some((c) => c[0] === "event" && c[1] === "conversion")).toBe(false);
  expect(cmds.some((c) => c[0] === "set" && c[1] === "user_data")).toBe(false);
});
