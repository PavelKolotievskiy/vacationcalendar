import { expect, test } from "@playwright/test";

test("шкала невыгодных месяцев показывает худший месяц и потерю", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
  await page.goto("/calendar");

  await page.getByPlaceholder("Оклад, ₽").fill("100000");
  await expect(page.getByText("Худший месяц 2026-01")).toBeVisible();
  await expect(page.locator('[data-month="2026-01"]')).toBeVisible();
  await expect(page.locator('[data-month="2026-01"]')).toContainText("потеря: 24 914,66 ₽");
});
