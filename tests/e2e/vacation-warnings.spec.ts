import { expect, test } from "@playwright/test";
import { calendarFor, currentYear, monthKey } from "./support/calendar";

test("перебор дней года показывает предупреждение, но отпуск остаётся отмеченным", async ({ page }) => {
  const year = currentYear();
  test.skip(!calendarFor(year), `нет данных календаря на ${year} год`);

  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
  await page.goto("/calendar");

  const start = `${monthKey(year, 1)}-01`;
  const end = `${monthKey(year, 1)}-31`;
  await page.locator(`[data-day="${start}"]`).hover();
  await page.mouse.down();
  await page.locator(`[data-day="${end}"]`).hover();
  await page.mouse.up();

  await expect(page.getByText("Отмечено 31 дней, это больше длины основного отпуска 28 дней")).toBeVisible();
  await expect(page.locator(`[data-day="${end}"][data-period]`)).toBeVisible();
});

test("ранний отпуск не даёт предупреждений: право на отпуск не оценивается", async ({ page }) => {
  const year = currentYear();
  test.skip(!calendarFor(year), `нет данных календаря на ${year} год`);

  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}-early@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
  await page.goto("/calendar");

  await page.getByLabel("Дата трудоустройства").fill(`${year}-05-01`);
  await page.getByRole("button", { name: "Сохранить профиль" }).click();
  await expect(page.getByText("Сохранено")).toBeVisible();

  const start = `${monthKey(year, 7)}-01`;
  const end = `${monthKey(year, 7)}-14`;
  await page.locator(`[data-day="${start}"]`).hover();
  await page.mouse.down();
  await page.locator(`[data-day="${end}"]`).hover();
  await page.mouse.up();

  await expect(page.locator(`[data-day="${end}"][data-period]`)).toBeVisible();
  await expect(page.getByText(/раньше 6 месяцев/)).toHaveCount(0);
  await expect(page.getByText(/два года без отпуска/)).toHaveCount(0);
});
