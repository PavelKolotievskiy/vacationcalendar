import { expect, test } from "@playwright/test";

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
}

test("экспорт отдаёт список дней и CSV без денежных сумм", async ({ page }) => {
  await signIn(page);

  await page.evaluate(() =>
    fetch("/api/periods", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ start: "2026-01-01", end: "2026-01-14" }),
    }),
  );

  const text = await page.evaluate(() => fetch("/api/export/list").then((response) => response.text()));
  expect(text).toContain("2026-01-01 - 2026-01-14");
  expect(text).toContain("оплачивается 6");

  const csv = await page.evaluate(() => fetch("/api/export/csv").then((response) => response.text()));
  expect(csv).toContain("start,end,selectedDays,paidDays,months,workingDays");
  expect(csv).toContain("2026-01,15");

  await page.getByRole("button", { name: "Скачать JPEG" }).click();
  await expect(page.getByText("Перетащи по дням")).toBeVisible();
});

test("экспорт берёт запрошенный год, а не текущий", async ({ page }) => {
  await signIn(page);

  const created = await page.evaluate(() =>
    fetch("/api/periods", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ start: "2027-01-05", end: "2027-01-09" }),
    }).then((response) => response.status),
  );
  expect(created).toBe(201);

  const csv2027 = await page.evaluate(() => fetch("/api/export/csv?year=2027").then((response) => response.text()));
  expect(csv2027).toContain("2027-01-05,2027-01-09,5,1,2027-01,15");

  const csv2026 = await page.evaluate(() => fetch("/api/export/csv?year=2026").then((response) => response.text()));
  expect(csv2026).not.toContain("2027-01-05");

  const missingYear = await page.evaluate(() => fetch("/api/export/csv?year=2030").then((response) => response.status));
  expect(missingYear).toBe(404);
});
