import { describe, expect, it } from "vitest";
import { loadProductionCalendar } from "../lib/production-calendar";
import { periodsWithinYears, splitPeriodByYear } from "../lib/vacation-calc";

describe("Период отпуска через границу года", () => {
  it("24.12.2026-12.01.2027 остаётся одним Периодом и раскладывается по годам", () => {
    const parts = splitPeriodByYear({ start: "2026-12-24", end: "2027-01-12" }, loadProductionCalendar);
    expect(parts.map((part) => part.year)).toEqual([2026, 2027]);
    expect(parts[0]).toMatchObject({ start: "2026-12-24", end: "2026-12-31", selectedDays: 8, paidDays: 8 });
    expect(parts[1]).toMatchObject({ start: "2027-01-01", end: "2027-01-12", selectedDays: 12, paidDays: 4 });
  });

  it("Период вне доступных лет в расчёт не попадает", () => {
    const periods = [
      { start: "2026-07-01", end: "2026-07-14" },
      { start: "2030-07-01", end: "2030-07-14" },
      { start: "2027-12-24", end: "2028-01-12" },
    ];
    expect(periodsWithinYears(periods, [2026, 2027])).toEqual([{ start: "2026-07-01", end: "2026-07-14" }]);
  });
});
