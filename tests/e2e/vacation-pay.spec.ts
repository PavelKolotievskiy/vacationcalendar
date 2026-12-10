import { expect, test } from "@playwright/test";
import { vacationPay } from "../../lib/vacation-pay";
import { formatRub } from "../../lib/money-format";
import { calendarFor, currentYear, holidaysIn, monthKey } from "./support/calendar";

test("оклад считается в браузере и не уходит на сервер", async ({ page }) => {
  const year = currentYear();
  const calendar = calendarFor(year);
  test.skip(!calendar, `нет данных календаря на ${year} год`);

  const start = `${monthKey(year, 1)}-01`;
  const end = `${monthKey(year, 1)}-14`;
  const paidDays = 14 - holidaysIn(calendar!, start, end);
  const total = vacationPay({ salary: 100_000, paidDays });

  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();

  await page.evaluate(
    ({ start, end }) =>
      fetch("/api/periods", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ start, end }),
      }),
    { start, end },
  );
  await page.goto("/calendar");

  const bodies: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/")) bodies.push(`${request.method()} ${request.url()} ${request.postData() ?? ""}`);
  });

  await page.getByPlaceholder("Оклад, ₽").fill("100000");
  await expect(page.getByText(`отпускные ${formatRub(total)}, потеря`)).toBeVisible();
  await expect(page.getByText(`Всего отпускных: ${formatRub(total)}`)).toBeVisible();

  await page.getByPlaceholder("Оклад, ₽").fill("0");
  await expect(page.getByText("Оклад должен быть положительным числом")).toBeVisible();

  expect(bodies.some((entry) => entry.includes("100000"))).toBe(false);
});
