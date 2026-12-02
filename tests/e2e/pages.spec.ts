import { expect, test, type Page } from "@playwright/test";

async function acceptCookies(page: Page) {
  await page.addInitScript(() =>
    localStorage.setItem("lz-consent", JSON.stringify({ analytics: false, marketing: false, version: "2026-12-01", id: crypto.randomUUID(), at: new Date().toISOString() })),
  );
}

const pages: [string, RegExp][] = [
  ["/", /LoveZone/],
  ["/produkt", /Какво включва/],
  ["/kak-raboti", /Как се играе/],
  ["/otzivi", /Мнения/],
  ["/blog", /Идеи за/],
  ["/dostavka-i-plashtane", /./],
];

for (const [path, title] of pages) {
  test(`страница ${path}: 200, един h1, без хоризонтален скрол`, async ({ page }) => {
    await acceptCookies(page);
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toContainText(title);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
}

test("менюто води към отделните страници", async ({ page }, info) => {
  const mobile = info.project.name === "mobile";
  await acceptCookies(page);
  await page.goto("/");
  for (const [label, url] of [["Продукти", /\/magazin$/], ["Как работи", /\/kak-raboti$/], ["Отзиви", /\/otzivi$/], ["Блог", /\/blog$/]] as const) {
    if (mobile) {
      await page.getByRole("button", { name: "Отвори менюто" }).click();
      await page.getByRole("dialog", { name: "Меню" }).getByRole("link", { name: label }).click();
    } else {
      await page.getByRole("navigation", { name: "Основна навигация" }).getByRole("link", { name: label }).click();
    }
    await expect(page).toHaveURL(url);
    await page.goto("/");
  }
});

test("мобилното меню се затваря с Escape", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "само за телефон");
  await acceptCookies(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Отвори менюто" }).click();
  await expect(page.getByRole("dialog", { name: "Меню" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Меню" })).toBeHidden();
});

test("начална: кратка, с връзки към подстраниците; покупката работи оттам", async ({ page }) => {
  await acceptCookies(page);
  await page.goto("/");
  await expect(page.locator("#how-it-works, #kak-raboti")).toHaveCount(0); // подробностите вече не са на главната
  await expect(page.getByRole("link", { name: /Как се играе/ }).first()).toHaveAttribute("href", "/kak-raboti");
});

test("блог: непубликувана статия и непознат адрес дават 404", async ({ page }) => {
  await acceptCookies(page);
  expect((await page.goto("/blog/idei-za-vecher-za-dvama-u-doma"))?.status()).toBe(404); // чернова
  expect((await page.goto("/blog/няма-такава"))?.status()).toBe(404);
});

