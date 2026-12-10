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

  const jan = page.locator("div", { has: page.getByRole("heading", { name: "2026-01", exact: false }) }).first();
  await expect(jan.getByText("Пн")).toBeVisible();
  await expect(jan.getByText("Вс")).toBeVisible();

  const day1 = jan.locator('[data-day="2026-01-01"]');
  const day3 = jan.locator('[data-day="2026-01-03"]');
  const day4 = jan.locator('[data-day="2026-01-04"]');
  const thu = jan.getByText("Чт", { exact: true });
  const sat = jan.getByText("Сб", { exact: true });
  const sun = jan.getByText("Вс", { exact: true });

  const [b1, b3, b4, bThu, bSat, bSun] = await Promise.all([
    day1.boundingBox(),
    day3.boundingBox(),
    day4.boundingBox(),
    thu.boundingBox(),
    sat.boundingBox(),
    sun.boundingBox(),
  ]);
  expect(b1 && bThu && Math.abs(b1.x - bThu.x) < 8).toBeTruthy();
  expect(b3 && bSat && Math.abs(b3.x - bSat.x) < 8).toBeTruthy();
  expect(b4 && bSun && Math.abs(b4.x - bSun.x) < 8).toBeTruthy();
});
