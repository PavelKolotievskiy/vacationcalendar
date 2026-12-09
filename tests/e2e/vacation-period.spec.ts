import { expect, test } from "@playwright/test";

async function dragDays(page: import("@playwright/test").Page, from: string, to: string) {
  await page.locator(`[data-day="${from}"]`).hover();
  await page.mouse.down();
  await page.locator(`[data-day="${to}"]`).hover();
  await page.mouse.up();
}

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
}

test("drag отмечает Период отпуска, он переживает перезагрузку", async ({ page }) => {
  await signIn(page);
  await page.goto("/calendar");

  await dragDays(page, "2026-07-06", "2026-07-12");

  await expect(page.locator('[data-day="2026-07-06"][data-period]')).toBeVisible();
  await expect(page.locator('[data-day="2026-07-09"][data-period]')).toBeVisible();

  await page.reload();
  await expect(page.locator('[data-day="2026-07-12"][data-period]')).toBeVisible();
});

test("клик по Периоду удаляет его", async ({ page }) => {
  await signIn(page);
  await page.goto("/calendar");

  await dragDays(page, "2026-09-01", "2026-09-05");
  await expect(page.locator('[data-day="2026-09-03"][data-period]')).toBeVisible();

  await page.locator('[data-day="2026-09-03"]').click();
  await expect(page.locator('[data-day="2026-09-03"]')).not.toHaveAttribute("data-period");
});
