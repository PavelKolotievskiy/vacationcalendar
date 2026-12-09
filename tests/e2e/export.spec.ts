import { expect, test } from "@playwright/test";

test("экспорт отдаёт список дней и CSV без денежных сумм", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();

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
