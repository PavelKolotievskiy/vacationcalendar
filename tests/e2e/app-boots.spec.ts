import { expect, test } from "@playwright/test";

test("календарь доступен только после входа", async ({ page }) => {
  await page.goto("/calendar");
  await expect(page.getByRole("heading", { name: "Вход" })).toBeVisible();
});
