import { describe, expect, it } from "vitest";
import { loadYearGrid } from "../lib/load-year-grid";
import { yearVacationStats } from "../lib/vacation-stats";

describe("статистика года", () => {
  it("суммирует выделенные, рабочие и оплачиваемые дни Периодов года", () => {
    const stats = yearVacationStats(
      {
        year: 2026,
        periods: [
          { start: "2026-01-01", end: "2026-01-14" },
          { start: "2026-07-01", end: "2026-07-14" },
        ],
      },
      loadYearGrid,
    );
    expect(stats.selectedDays).toBe(28);
    expect(stats.workingDays).toBe(13);
    expect(stats.paidDays).toBe(20);
    expect(stats.periods).toEqual([
      { start: "2026-01-01", end: "2026-01-14", selectedDays: 14, workingDays: 3, paidDays: 6, holidaysInside: 8 },
      { start: "2026-07-01", end: "2026-07-14", selectedDays: 14, workingDays: 10, paidDays: 14, holidaysInside: 0 },
    ]);
  });

  it("Период через границу года попадает в статистику обоих годов своими частями", () => {
    const crossYear = [{ start: "2026-12-24", end: "2027-01-12" }];
    const in2026 = yearVacationStats({ year: 2026, periods: crossYear }, loadYearGrid);
    const in2027 = yearVacationStats({ year: 2027, periods: crossYear }, loadYearGrid);
    expect(in2026).toMatchObject({ selectedDays: 8, workingDays: 5, paidDays: 8 });
    expect(in2027).toMatchObject({ selectedDays: 12, workingDays: 2, paidDays: 4 });
  });

  it("год без Периодов даёт нули, а не ошибку", () => {
    expect(yearVacationStats({ year: 2026, periods: [] }, loadYearGrid)).toMatchObject({
      selectedDays: 0,
      workingDays: 0,
      paidDays: 0,
      periods: [],
    });
  });
});
