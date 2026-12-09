import { expect, test } from "@playwright/test";

test("перебор дней года показывает предупреждение, но отпуск остаётся отмеченным", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
  await page.goto("/calendar");

  await page.locator('[data-day="2026-01-01"]').hover();
  await page.mouse.down();
  await page.locator('[data-day="2026-01-31"]').hover();
  await page.mouse.up();

  await expect(page.getByText("Отмечено 31 дней, это больше длины основного отпуска 28 дней")).toBeVisible();
  await expect(page.locator('[data-day="2026-01-31"][data-period]')).toBeVisible();
});
