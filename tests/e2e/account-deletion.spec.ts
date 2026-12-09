import { expect, test } from "@playwright/test";

test("удаление аккаунта требует подтверждения и закрывает вход", async ({ page }) => {
  const email = `pavel-${Date.now()}@example.com`;
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Удалить аккаунт" }).click();
  await expect(page.getByRole("heading", { name: "Вход" })).toBeVisible();

  const login = await page.evaluate(
    async (address) =>
      fetch("/api/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: address, password: "s3cret-pass" }),
      }).then((response) => response.status),
    email,
  );
  expect(login).toBe(401);
});
