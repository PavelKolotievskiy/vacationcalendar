import { expect, test } from "@playwright/test";

test("годовые сетки текущего и следующего года с праздниками", async ({ page }) => {
  const email = `pavel-${Date.now()}@example.com`;
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();

  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();

  const year = new Date().getUTCFullYear();
  await expect(page.getByRole("button", { name: String(year) })).toBeVisible();
  await expect(page.getByRole("button", { name: String(year + 1) })).toBeVisible();

  await expect(page.locator('[data-day="2026-01-01"][data-kind="holiday"]')).toBeVisible();
  await expect(page.locator('[data-day="2026-01-09"][data-kind="transferredDayOff"]')).toBeVisible();
  await expect(page.locator('[data-day="2026-01-12"][data-kind="working"]')).toBeVisible();
  await expect(page.getByText("рабочих дней: 15").first()).toBeVisible();
});
