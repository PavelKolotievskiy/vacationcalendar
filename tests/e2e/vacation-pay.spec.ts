import { expect, test } from "@playwright/test";

test("оклад считается в браузере и не уходит на сервер", async ({ page }) => {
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
  await page.goto("/calendar");

  const bodies: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/")) bodies.push(`${request.method()} ${request.url()} ${request.postData() ?? ""}`);
  });

  await page.getByPlaceholder("Оклад, ₽").fill("100000");
  await expect(page.getByText("отпускные 20 477,82 ₽")).toBeVisible();
  await expect(page.getByText("Всего отпускных: 20 477,82 ₽")).toBeVisible();

  await page.getByPlaceholder("Оклад, ₽").fill("0");
  await expect(page.getByText("Оклад должен быть положительным числом")).toBeVisible();

  expect(bodies.some((entry) => entry.includes("100000"))).toBe(false);
});
