import { describe, expect, it } from "vitest";
import { buildYearGrid } from "../lib/year-grid";
import { loadProductionCalendar } from "../lib/production-calendar";
import { selectionHint } from "../lib/selection-hint";

const grid = buildYearGrid(loadProductionCalendar(2026));
const days = grid.months.flatMap((month) => month.days);

describe("подсказка о выделении", () => {
  it("называет праздники внутри выделения и сколько дней оплачивается", () => {
    expect(selectionHint(days, { start: "2026-02-20", end: "2026-02-25" }, grid.holidays)).toBe(
      "из 6 выделенных дней 5 оплачиваются: 2026-02-23 праздничные",
    );
  });

  it("не зависит от направления выделения", () => {
    expect(selectionHint(days, { start: "2026-02-25", end: "2026-02-20" }, grid.holidays)).toBe(
      "из 6 выделенных дней 5 оплачиваются: 2026-02-23 праздничные",
    );
  });

  it("молчит, если праздников внутри нет", () => {
    expect(selectionHint(days, { start: "2026-07-06", end: "2026-07-12" }, grid.holidays)).toBe("");
  });

  it("считает только дни выделения, а не весь год", () => {
    expect(selectionHint(days, { start: "2026-01-01", end: "2026-01-10" }, grid.holidays)).toBe(
      "из 10 выделенных дней 2 оплачиваются: 2026-01-01, 2026-01-02, 2026-01-03, 2026-01-04, 2026-01-05, 2026-01-06, 2026-01-07, 2026-01-08 праздничные",
    );
  });
});
