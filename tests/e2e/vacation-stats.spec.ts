import { expect, test } from "@playwright/test";

test("панель статистики года считает выделенные и оплачиваемые дни", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
  await page.goto("/calendar");

  await page.locator('[data-day="2026-01-01"]').hover();
  await page.mouse.down();
  await page.locator('[data-day="2026-01-14"]').hover();
  await page.mouse.up();

  await expect(page.getByText("Выделено 14 дней, оплачивается 6")).toBeVisible();
  await expect(page.getByText("праздничных дней внутри 8")).toBeVisible();
});
