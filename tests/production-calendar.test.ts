import { describe, expect, it } from "vitest";

function captureError(run: () => unknown): Error | undefined {
  try {
    run();
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
  return undefined;
}
import { loadProductionCalendar, workingDaysInMonth } from "../lib/production-calendar";

describe("production calendar data", () => {
  for (const year of [2026, 2027]) {
    it(`${year}: monthly working days add up to the year total`, () => {
      const calendar = loadProductionCalendar(year);
      const months = Object.keys(calendar.workingDaysPerMonth).map((month) =>
        workingDaysInMonth(calendar, month),
      );
      expect(months.reduce((sum, days) => sum + days, 0)).toBe(calendar.totalWorkingDays);
    });
  }

  it("January 2026 is an unfavorable month with 15 working days", () => {
    expect(workingDaysInMonth(loadProductionCalendar(2026), "2026-01")).toBe(15);
  });

  it("January 2027 has 15 working days", () => {
    expect(workingDaysInMonth(loadProductionCalendar(2027), "2027-01")).toBe(15);
  });

  it("a year without calendar data is reported instead of silently miscalculating", () => {
    const error = captureError(() => loadProductionCalendar(2030));
    expect(error?.message).toContain("2030");
  });
});
