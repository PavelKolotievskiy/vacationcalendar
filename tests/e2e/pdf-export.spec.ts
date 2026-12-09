import { expect, test } from "@playwright/test";

test("PDF с суммами доступен только при введённом окладе", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${Date.now()}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
  await page.goto("/calendar");

  await page.evaluate(() =>
    fetch("/api/periods", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ start: "2026-01-01", end: "2026-01-14" }),
    }),
  );
  await page.reload();

  await expect(page.getByRole("button", { name: "Скачать PDF без сумм" })).toBeVisible();
  await expect(page.getByText("Без оклада денежные расчёты не показываются")).toBeVisible();

  await page.getByRole("button", { name: "Скачать PDF без сумм" }).click();

  await page.getByPlaceholder("Оклад, ₽").fill("100000");
  await expect(page.getByRole("button", { name: "Скачать PDF с суммами" })).toBeVisible();
  await page.getByRole("button", { name: "Скачать PDF с суммами" }).click();

  await expect(page.getByText("Всего отпускных: 20 477,82 ₽")).toBeVisible();
});
