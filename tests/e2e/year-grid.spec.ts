import { expect, test } from "@playwright/test";

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
}

test("годовые сетки текущего и следующего года с праздниками", async ({ page }) => {
  await signIn(page);

  const year = new Date().getUTCFullYear();
  await expect(page.getByRole("button", { name: String(year) })).toBeVisible();
  await expect(page.getByRole("button", { name: String(year + 1) })).toBeVisible();

  await expect(page.locator('[data-day="2026-01-01"][data-kind="holiday"]')).toBeVisible();
  await expect(page.locator('[data-day="2026-01-09"][data-kind="transferredDayOff"]')).toBeVisible();
  await expect(page.locator('[data-day="2026-01-12"][data-kind="working"]')).toBeVisible();
  await expect(page.getByText("рабочих дней: 15").first()).toBeVisible();
});

test("неделя начинается с понедельника: выходные в двух правых столбцах", async ({ page }) => {
  await signIn(page);

  const january = page.locator('[data-month-block="2026-01"]');
  await expect(january.getByText("Пн", { exact: true })).toBeVisible();
  await expect(january.getByText("Вс", { exact: true })).toBeVisible();

  // 1 января 2026 — четверг, 31 января — суббота, 1 ноября — воскресенье.
  await expect(january.locator('[data-day="2026-01-01"]')).toHaveAttribute("data-column", "4");
  await expect(january.locator('[data-day="2026-01-31"]')).toHaveAttribute("data-column", "6");
  await expect(page.locator('[data-month-block="2026-11"] [data-day="2026-11-01"]')).toHaveAttribute(
    "data-column",
    "7",
  );

  // Ни один выходной не должен уезжать в первые пять столбцов.
  const weekendsOutside = await page.$$eval('[data-kind="weekend"]', (days) =>
    days
      .filter((day) => !["6", "7"].includes(day.getAttribute("data-column") ?? ""))
      .map((day) => `${day.getAttribute("data-day")}:${day.getAttribute("data-column")}`),
  );
  expect(weekendsOutside).toEqual([]);
});
