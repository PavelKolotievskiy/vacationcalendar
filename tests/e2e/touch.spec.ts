import { expect, test, type Locator, type Page } from "@playwright/test";
import { calendarFor, currentYear, monthKey } from "./support/calendar";

// Телефон: сетка в одну колонку, hover отсутствует, события приходят с pointerType "touch".
test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

async function signIn(page: Page) {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(`pavel-${suffix}@example.com`);
  await page.getByPlaceholder("Пароль").fill("s3cret-pass");
  await page.getByRole("button", { name: "Зарегистрироваться" }).click();
  await expect(page.getByRole("heading", { name: "Календарь отпусков" })).toBeVisible();
}

async function center(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("у ячейки нет координат: она не отрисована");
  return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
}

test("перетаскивание пальцем отмечает Период", async ({ page }) => {
  const year = currentYear();
  test.skip(!calendarFor(year), `нет данных календаря на ${year} год`);

  await signIn(page);
  await page.goto("/calendar");

  const start = `${monthKey(year, 7)}-06`;
  const end = `${monthKey(year, 7)}-09`;
  const startCell = page.locator(`[data-day="${start}"]`);
  const endCell = page.locator(`[data-day="${end}"]`);
  await startCell.scrollIntoViewIfNeeded();

  const scrollBefore = await page.evaluate(() => window.scrollY);
  const touchStart = await center(startCell);
  const touchEnd = await center(endCell);
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [touchStart] });
  await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [touchEnd] });
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

  await expect(page.locator(`[data-day="${start}"][data-period]`)).toBeVisible();
  await expect(page.locator(`[data-day="${end}"][data-period]`)).toBeVisible();
  // touch-action: none на ячейках не даёт странице уехать во время выделения.
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);

  await page.reload();
  await expect(page.locator(`[data-day="${end}"][data-period]`)).toBeVisible();
});

test("короткий тап по дню сохраняет Период, а не теряет его", async ({ page }) => {
  const year = currentYear();
  test.skip(!calendarFor(year), `нет данных календаря на ${year} год`);

  await signIn(page);
  await page.goto("/calendar");

  const day = `${monthKey(year, 3)}-11`;
  const cell = page.locator(`[data-day="${day}"]`);
  await cell.scrollIntoViewIfNeeded();
  const point = await center(cell);
  await page.touchscreen.tap(point.x, point.y);

  await expect(page.locator(`[data-day="${day}"][data-period]`)).toBeVisible();
});
