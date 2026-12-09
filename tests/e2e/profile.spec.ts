import { expect, test } from "@playwright/test";

test("профиль создаётся с дефолтами и сохраняется", async ({ page }) => {
  const email = `pavel-${Date.now()}@example.com`;
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();

  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
  await expect(page.getByText("Основной отпуск, дней")).toBeVisible();

  await expect(page.getByLabel("Дата трудоустройства")).toHaveValue(/\d{4}-\d{2}-\d{2}/);
  await expect(page.getByLabel("Основной отпуск, дней")).toHaveValue("28");
  await page.getByLabel("Основной отпуск, дней").fill("35");
  await page.getByRole("button", { name: "Сохранить профиль" }).click();
  await expect(page.getByText("Сохранено")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Основной отпуск, дней")).toHaveValue("35");
});
