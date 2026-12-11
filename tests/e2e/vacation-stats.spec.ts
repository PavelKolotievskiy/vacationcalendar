import { expect, test } from "@playwright/test";
import { countPeriodDays } from "../../lib/vacation-calc";
import { loadYearGrid } from "../../lib/load-year-grid";
import { calendarFor, currentYear, holidaysIn, monthKey } from "./support/calendar";

test("панель «Даты отпуска» показывает календарные, рабочие и оплачиваемые дни", async ({ page }) => {
  const year = currentYear();
  const calendar = calendarFor(year);
  test.skip(!calendar, `нет данных календаря на ${year} год`);

  const start = `${monthKey(year, 1)}-01`;
  const end = `${monthKey(year, 1)}-14`;
  const paidDays = 14 - holidaysIn(calendar!, start, end);
  const workingDays = countPeriodDays({ start, end }, loadYearGrid).workingDays;

  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();

  const created = await page.evaluate(
    ({ start, end }) =>
      fetch("/api/periods", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ start, end }),
      }).then((response) => response.status),
    { start, end },
  );
  expect(created).toBe(201);

  await page.goto("/calendar");
  await expect(page.getByText("Отпуск: периоды и длительность")).toBeVisible();
  await expect(page.getByText("Календарных дней отпуска — 14")).toBeVisible();
  await expect(page.getByText(`Рабочих дней — ${workingDays}`)).toBeVisible();
  await expect(page.getByText(`Оплачивается — ${paidDays}`)).toBeVisible();
  await expect(page.getByText(`Праздничных дней внутри ${14 - paidDays}`)).toBeVisible();
});
