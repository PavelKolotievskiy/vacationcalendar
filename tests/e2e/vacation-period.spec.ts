import { expect, test } from "@playwright/test";
import { calendarFor, currentYear, monthKey } from "./support/calendar";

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
  const year = currentYear();
  test.skip(!calendarFor(year), `нет данных календаря на ${year} год`);

  await signIn(page);
  await page.goto("/calendar");

  const start = `${monthKey(year, 7)}-06`;
  const end = `${monthKey(year, 7)}-12`;
  await dragDays(page, start, end);

  await expect(page.locator(`[data-day="${start}"][data-period]`)).toBeVisible();
  await expect(page.locator(`[data-day="${monthKey(year, 7)}-09"][data-period]`)).toBeVisible();

  await page.reload();
  await expect(page.locator(`[data-day="${end}"][data-period]`)).toBeVisible();
});

test("два выделения подряд склеиваются в один Период", async ({ page }) => {
  const year = currentYear();
  test.skip(!calendarFor(year), `нет данных календаря на ${year} год`);

  await signIn(page);
  await page.goto("/calendar");

  const month = monthKey(year, 7);
  await dragDays(page, `${month}-06`, `${month}-08`);
  await expect(page.locator(`[data-day="${month}-08"][data-period]`)).toBeVisible();

  await dragDays(page, `${month}-09`, `${month}-12`);
  // Ждём ответ на сохранение: до него в сетке ещё два Периода.
  await expect(page.locator(`[data-day="${month}-12"][data-period]`)).toBeVisible();

  const periodIds: (string | null)[] = [];
  for (const day of ["06", "07", "08", "09", "10", "11", "12"]) {
    periodIds.push(await page.locator(`[data-day="${month}-${day}"]`).getAttribute("data-period"));
  }
  expect(new Set(periodIds).size).toBe(1);
  expect(periodIds[0]).not.toBeNull();

  await page.reload();
  await expect(page.locator(`[data-day="${month}-06"][data-period]`)).toBeVisible();
  await expect(page.locator(`[data-day="${month}-12"][data-period]`)).toBeVisible();
});

test("клик по Периоду удаляет его", async ({ page }) => {  const year = currentYear();
  test.skip(!calendarFor(year), `нет данных календаря на ${year} год`);

  await signIn(page);
  await page.goto("/calendar");

  const start = `${monthKey(year, 9)}-01`;
  const end = `${monthKey(year, 9)}-05`;
  await dragDays(page, start, end);
  await expect(page.locator(`[data-day="${monthKey(year, 9)}-03"][data-period]`)).toBeVisible();

  await page.locator(`[data-day="${monthKey(year, 9)}-03"]`).click();
  await expect(page.locator(`[data-day="${monthKey(year, 9)}-03"]`)).not.toHaveAttribute("data-period");
});
