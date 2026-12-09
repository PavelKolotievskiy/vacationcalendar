import { expect, test } from "@playwright/test";

test("панель статистики года показывает выделенные и оплачиваемые дни", async ({ page, request }) => {
  const email = `pavel-${Date.now()}@example.com`;
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();

  const created = await request.post("/api/periods", {
    data: { start: "2026-01-01", end: "2026-01-14" },
  });
  expect(created.ok()).toBe(true);

  await page.goto("/calendar");
  await expect(page.getByText("Выделено 14 дней, оплачивается 6")).toBeVisible();
  await expect(page.getByText("праздничных дней внутри 8")).toBeVisible();
});
