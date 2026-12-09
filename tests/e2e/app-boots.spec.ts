import { expect, test } from "@playwright/test";

test("календарь доступен только после входа", async ({ page }) => {
  await page.goto("/calendar");
  await expect(page.getByRole("heading", { name: "Вход" })).toBeVisible();
});

test("регистрация и вход открывают календарь", async ({ page }) => {
  const email = `pavel-${Date.now()}@example.com`;
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
});
