import { expect, test } from "@playwright/test";
import { calendarFor, currentYear, mondayFirstColumn, monthKey } from "./support/calendar";

test("годовые сетки текущего и следующего года с праздниками", async ({ page }) => {
  const year = currentYear();
  const calendar = calendarFor(year);
  test.skip(!calendar, `нет данных календаря на ${year} год`);

  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();

  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();

  await expect(page.getByRole("button", { name: String(year) })).toBeVisible();
  await expect(page.getByRole("button", { name: String(year + 1) })).toBeVisible();

  await expect(page.locator(`[data-day="${year}-01-01"][data-kind="holiday"]`)).toBeVisible();
  await expect(page.locator('[data-kind="transferredDayOff"]').first()).toBeVisible();
  await expect(page.locator('[data-kind="working"]').first()).toBeVisible();
  await expect(
    page.getByText(`рабочих дней: ${calendar!.workingDaysPerMonth[monthKey(year, 1)]}`).first(),
  ).toBeVisible();
});

test("неделя начинается с понедельника: выходные в двух правых столбцах", async ({ page }) => {
  const year = currentYear();
  const calendar = calendarFor(year);
  test.skip(!calendar, `нет данных календаря на ${year} год`);

  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();

  const january = page.locator(`[data-month-block="${monthKey(year, 1)}"]`);
  await expect(january.getByText("Пн", { exact: true })).toBeVisible();
  await expect(january.getByText("Вс", { exact: true })).toBeVisible();

  const januaryFirst = `${monthKey(year, 1)}-01`;
  await expect(january.locator(`[data-day="${januaryFirst}"]`)).toHaveAttribute(
    "data-column",
    String(mondayFirstColumn(januaryFirst)),
  );

  // Ни один выходной не должен уезжать в первые пять столбцов.
  const weekendsOutside = await page.$$eval('[data-kind="weekend"]', (days) =>
    days
      .filter((day) => !["6", "7"].includes(day.getAttribute("data-column") ?? ""))
      .map((day) => `${day.getAttribute("data-day")}:${day.getAttribute("data-column")}`),
  );
  expect(weekendsOutside).toEqual([]);
});
