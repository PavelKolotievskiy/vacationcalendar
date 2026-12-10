import { expect, test } from "@playwright/test";
import { calendarFor, currentYear, monthKey } from "./support/calendar";

test("Период можно отметить с клавиатуры", async ({ page }) => {
  const year = currentYear();
  test.skip(!calendarFor(year), `нет данных календаря на ${year} год`);

  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
  await page.goto("/calendar");

  const start = `${monthKey(year, 7)}-06`;
  const end = `${monthKey(year, 7)}-09`;
  await page.locator(`[data-day="${start}"]`).focus();
  await expect(page.locator(`[data-day="${start}"]`)).toBeFocused();

  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");

  await expect(page.locator(`[data-day="${start}"][data-period]`)).toBeVisible();
  await expect(page.locator(`[data-day="${end}"][data-period]`)).toBeVisible();
});

test("Escape отменяет выделение с клавиатуры", async ({ page }) => {
  const year = currentYear();
  test.skip(!calendarFor(year), `нет данных календаря на ${year} год`);

  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
  await page.goto("/calendar");

  const start = `${monthKey(year, 8)}-03`;
  await page.locator(`[data-day="${start}"]`).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");

  await expect(page.locator(`[data-day="${start}"][data-period]`)).toHaveCount(0);
});
