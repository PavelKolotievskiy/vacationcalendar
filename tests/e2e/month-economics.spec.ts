import { expect, test } from "@playwright/test";
import { buildYearGrid } from "../../lib/year-grid";
import { loadProductionCalendar } from "../../lib/production-calendar";
import { monthlyEconomics, worstMonth } from "../../lib/month-economics";
import { monthName } from "../../lib/month-names";
import { formatRub } from "../../lib/money-format";
import { calendarFor, currentYear } from "./support/calendar";

test("шкала невыгодных месяцев показывает худший месяц и потерю", async ({ page }) => {
  const year = currentYear();
  const calendar = calendarFor(year);
  test.skip(!calendar, `нет данных календаря на ${year} год`);

  const grid = buildYearGrid(loadProductionCalendar(year));
  const worst = worstMonth(monthlyEconomics({ salary: 100_000, months: grid.months, holidays: calendar!.holidays }))!;

  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
  await page.goto("/calendar");

  await page.getByPlaceholder("Оклад, ₽").fill("100000");
  await expect(page.getByText(`Худший месяц для отпуска — ${monthName(worst.month)}`)).toBeVisible();

  await page.getByText("Справочно: если взять отпуск на весь месяц").click();
  await expect(page.locator(`[data-month="${worst.month}"]`)).toContainText(formatRub(worst.loss));

  const order = await page
    .locator("[data-month]")
    .evaluateAll((rows) => rows.map((row) => row.getAttribute("data-month")));
  expect(order).toEqual(Array.from({ length: 12 }, (_, index) => `${year}-${String(index + 1).padStart(2, "0")}`));
});
