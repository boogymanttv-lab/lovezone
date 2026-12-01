import { expect, test, type Page } from "@playwright/test";


// Предварително записан избор „само необходими“ (версията е от настройките по подразбиране)
async function acceptCookies(page: Page) {
  await page.addInitScript(() =>
    localStorage.setItem("lz-consent", JSON.stringify({ analytics: false, marketing: false, version: "2026-12-01", id: crypto.randomUUID(), at: new Date().toISOString() })),
  );
}

test("поръчка от край до край с наложен платеж и проследяване", async ({ page }, info) => {
  const mobile = info.project.name === "mobile";
  await acceptCookies(page);
  await page.goto("/");
  await expect(page.locator("h1")).toHaveCount(1);
  await page.locator(mobile ? "#paketi label" : "#paketi-d label").filter({ hasText: "LoveZone" }).first().click();
  await page.locator(mobile ? "#main-cta-mobile" : "#main-cta-desktop").click();
  await page.getByRole("dialog", { name: "Количка" }).getByRole("link", { name: "Към поръчка" }).click();
  await expect(page).toHaveURL(/\/porachka$/);

  await page.fill('[name="firstName"]', "Тест");
  await page.fill('[name="lastName"]', "Клиент");
  await page.fill('[name="phone"]', "0888 555 444");
  await page.fill('[name="email"]', "test@example.com");
  await page.getByRole("combobox").fill("соф");
  await page.getByRole("option").first().click();
  await expect(page.getByText("Офис Младост 1")).toBeVisible();

  // Без съгласие с общите условия поръчката не се изпраща
  await page.getByRole("button", { name: /Поръчка със задължение за плащане/ }).click();
  await expect(page.getByText("Необходимо е да приемете Общите условия")).toBeVisible();

  await page.check('[name="terms"]');
  await page.check('[name="adult"]');
  await expect(page.locator('[name="marketing"]')).not.toBeChecked();
  await page.getByRole("button", { name: /Поръчка със задължение за плащане/ }).click();

  await expect(page).toHaveURL(/\/porachka\/uspeshna\?t=/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Поръчката е приета");
  const number = (await page.locator("p.eyebrow").first().textContent())!.replace("Поръчка ", "").trim();
  expect(number).toMatch(/^LZ-\d+$/);

  await page.getByRole("link", { name: "Проследи поръчката" }).click();
  await page.fill('input[autocomplete="tel"]', "0888555444");
  await page.getByRole("button", { name: "Провери" }).click();
  await expect(page.getByText(`Поръчка ${number}`)).toBeVisible();
  await expect(page.getByText("Приета").first()).toBeVisible();
});

test("невалиден телефон показва грешка до полето", async ({ page }) => {
  await acceptCookies(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("lz-cart-v2"))
      localStorage.setItem("lz-cart-v2", JSON.stringify({ state: { lines: [{ code: "single", qty: 1 }], selected: "single" }, version: 0 }));
  });
  await page.goto("/porachka");
  await page.fill('[name="firstName"]', "Тест");
  await page.fill('[name="lastName"]', "Клиент");
  await page.fill('[name="phone"]', "123");
  await page.getByRole("combobox").fill("пловдив");
  await page.getByRole("option").first().click();
  await page.check('[name="terms"]');
  await page.check('[name="adult"]');
  await page.getByRole("button", { name: /Поръчка със задължение за плащане/ }).click();
  await expect(page.getByText(/валиден български телефон/)).toBeVisible();
});

test("банерът за бисквитки не зарежда тагове преди избор", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "Бисквитки" })).toBeVisible();
  await page.waitForTimeout(800);
  expect(requests.some((u) => /googletagmanager|facebook\.net/.test(u))).toBe(false);
});
