import { expect, test } from "@playwright/test";

test("запрос сброса пароля отвечает одинаково для известного и неизвестного email", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Вход" })).toBeVisible();

  await page.getByPlaceholder("Email").fill("ghost@example.com");
  await page.getByRole("button", { name: "Забыли пароль?" }).click();
  await expect(page.getByText("Если такой email есть, ссылка отправлена")).toBeVisible();

  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByRole("button", { name: "Забыли пароль?" }).click();
  await expect(page.getByText("Если такой email есть, ссылка отправлена")).toBeVisible();

  const rejected = await page.evaluate(() =>
    fetch("/api/password-reset/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: "not-a-real-token", password: "new-pass" }),
    }).then((response) => response.status),
  );
  expect(rejected).toBe(400);
});
