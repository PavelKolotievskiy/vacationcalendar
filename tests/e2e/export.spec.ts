import { expect, test } from "@playwright/test";
import { countPeriodDays } from "../../lib/vacation-calc";
import { loadYearGrid } from "../../lib/load-year-grid";
import { calendarFor, currentYear, holidaysIn, monthKey } from "./support/calendar";

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
}

test("экспорт отдаёт список дней и CSV без денежных сумм", async ({ page }) => {
  const year = currentYear();
  const calendar = calendarFor(year);
  test.skip(!calendar, `нет данных календаря на ${year} год`);

  const start = `${monthKey(year, 1)}-01`;
  const end = `${monthKey(year, 1)}-14`;
  const paidDays = 14 - holidaysIn(calendar!, start, end);
  const workingDays = countPeriodDays({ start, end }, loadYearGrid).workingDays;
  const januaryWorkingDays = calendar!.workingDaysPerMonth[monthKey(year, 1)];

  await signIn(page);

  await page.evaluate(
    ({ start, end }) =>
      fetch("/api/periods", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ start, end }),
      }),
    { start, end },
  );

  const text = await page.evaluate(() => fetch("/api/export/list").then((response) => response.text()));
  expect(text).toContain(`${start} - ${end}`);
  expect(text).toContain(`рабочих ${workingDays}, оплачивается ${paidDays}`);

  const csv = await page.evaluate(() => fetch("/api/export/csv").then((response) => response.text()));
  expect(csv).toContain("start,end,selectedDays,workingDays,paidDays,months,monthWorkingDays");
  expect(csv).toContain(`${monthKey(year, 1)},${januaryWorkingDays}`);

  await page.getByRole("button", { name: "Скачать JPEG" }).click();
  await expect(page.getByText("Перетащи по дням")).toBeVisible();
});

test("экспорт берёт запрошенный год, а не текущий", async ({ page }) => {
  const year = currentYear();
  const nextYear = year + 1;
  const calendar = calendarFor(nextYear);
  test.skip(!calendar, `нет данных календаря на ${nextYear} год`);

  const start = `${monthKey(nextYear, 1)}-05`;
  const end = `${monthKey(nextYear, 1)}-09`;
  const paidDays = 5 - holidaysIn(calendar!, start, end);
  const workingDays = countPeriodDays({ start, end }, loadYearGrid).workingDays;
  const januaryWorkingDays = calendar!.workingDaysPerMonth[monthKey(nextYear, 1)];

  await signIn(page);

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

  const csvNextYear = await page.evaluate((year) => fetch(`/api/export/csv?year=${year}`).then((response) => response.text()), nextYear);
  expect(csvNextYear).toContain(
    `${start},${end},5,${workingDays},${paidDays},${monthKey(nextYear, 1)},${januaryWorkingDays}`,
  );

  const csvThisYear = await page.evaluate((year) => fetch(`/api/export/csv?year=${year}`).then((response) => response.text()), year);
  expect(csvThisYear).not.toContain(start);

  const missingYear = await page.evaluate(
    (year) => fetch(`/api/export/csv?year=${year}`).then((response) => response.status),
    year + 10,
  );
  expect(missingYear).toBe(404);
});
