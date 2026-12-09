import { describe, expect, it } from "vitest";
import { loadProductionCalendar } from "../lib/production-calendar";
import { yearVacationStats } from "../lib/vacation-stats";

describe("статистика года", () => {
  it("суммирует выделенные и оплачиваемые дни Периодов года", () => {
    const stats = yearVacationStats(
      { year: 2026, periods: [{ start: "2026-01-01", end: "2026-01-14" }, { start: "2026-07-01", end: "2026-07-14" }] },
      loadProductionCalendar,
    );
    expect(stats.selectedDays).toBe(28);
    expect(stats.paidDays).toBe(20);
    expect(stats.periods).toEqual([
      { start: "2026-01-01", end: "2026-01-14", selectedDays: 14, paidDays: 6, holidaysInside: 8 },
      { start: "2026-07-01", end: "2026-07-14", selectedDays: 14, paidDays: 14, holidaysInside: 0 },
    ]);
  });

  it("Период через границу года попадает в статистику обоих годов своими частями", () => {
    const crossYear = [{ start: "2026-12-24", end: "2027-01-12" }];
    const in2026 = yearVacationStats({ year: 2026, periods: crossYear }, loadProductionCalendar);
    const in2027 = yearVacationStats({ year: 2027, periods: crossYear }, loadProductionCalendar);
    expect(in2026).toMatchObject({ selectedDays: 8, paidDays: 8 });
    expect(in2027).toMatchObject({ selectedDays: 12, paidDays: 4 });
  });

  it("год без Периодов даёт нули, а не ошибку", () => {
    expect(yearVacationStats({ year: 2026, periods: [] }, loadProductionCalendar)).toMatchObject({
      selectedDays: 0,
      paidDays: 0,
      periods: [],
    });
  });
});
