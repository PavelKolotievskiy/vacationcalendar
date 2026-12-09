import { expect, test } from "@playwright/test";

test("панель статистики года показывает выделенные и оплачиваемые дни", async ({ page }) => {
  const email = `pavel-${Date.now()}@example.com`;
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();

  const created = await page.evaluate(() =>
    fetch("/api/periods", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ start: "2026-01-01", end: "2026-01-14" }),
    }).then((response) => response.status),
  );
  expect(created).toBe(201);

  await page.goto("/calendar");
  const panel = await page.evaluate(() => document.body.innerText);
  console.log("PANEL:", panel.split("\n").filter((line) => line.includes("Выделено") || line.includes("оплачивается") || line.includes("Статистика")).join(" | "));
  await expect(page.getByText("Выделено 14 дней, оплачивается 6")).toBeVisible();
  await expect(page.getByText("праздничных дней внутри 8")).toBeVisible();
});
