import { describe, expect, it } from "vitest";
import { buildYearGrid } from "../lib/year-grid";
import { loadProductionCalendar, workingDaysInMonth } from "../lib/production-calendar";

function captureError(run: () => unknown): Error | undefined {
  try {
    run();
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
  return undefined;
}

const isWeekend = (date: string) => {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return weekday === 0 || weekday === 6;
};

/** Независимый пересчёт рабочих дней: будни минус праздники и переносы плюс рабочие субботы. */
function recomputeWorkingDays(year: number): Record<string, number> {
  const calendar = loadProductionCalendar(year);
  const holidays = new Set(calendar.holidays);
  const daysOff = new Set(calendar.additionalDaysOff);
  const workingWeekends = new Set(
    calendar.transfers.map((transfer) => transfer.from).filter((date) => isWeekend(date) && !holidays.has(date)),
  );

  const perMonth: Record<string, number> = {};
  for (const month of buildYearGrid(calendar).months) {
    perMonth[month.month] = month.days.filter((day) => {
      if (workingWeekends.has(day.date)) return true;
      if (isWeekend(day.date)) return false;
      return !holidays.has(day.date) && !daysOff.has(day.date);
    }).length;
  }
  return perMonth;
}

describe("production calendar data", () => {
  for (const year of [2026, 2027]) {
    it(`${year}: monthly working days add up to the year total`, () => {
      const calendar = loadProductionCalendar(year);
      const months = Object.keys(calendar.workingDaysPerMonth).map((month) =>
        workingDaysInMonth(calendar, month),
      );
      expect(months.reduce((sum, days) => sum + days, 0)).toBe(calendar.totalWorkingDays);
    });

    it(`${year}: working days match an independent recount`, () => {
      const calendar = loadProductionCalendar(year);
      expect(recomputeWorkingDays(year)).toEqual(calendar.workingDaysPerMonth);
    });
  }

  it("January 2026 is an unfavorable month with 15 working days", () => {
    expect(workingDaysInMonth(loadProductionCalendar(2026), "2026-01")).toBe(15);
  });

  it("January 2027 has 15 working days", () => {
    expect(workingDaysInMonth(loadProductionCalendar(2027), "2027-01")).toBe(15);
  });

  it("перенесённая рабочая суббота и её выходной видны в сетке", () => {
    const february = buildYearGrid(loadProductionCalendar(2027)).months.find((month) => month.month === "2027-02")!;
    const kindOf = (date: string) => february.days.find((day) => day.date === date)?.kind;
    expect(kindOf("2027-02-20")).toBe("working");
    expect(kindOf("2027-02-22")).toBe("transferredDayOff");
    expect(february.workingDays).toBe(19);
  });

  it("2027: сокращённые предпраздничные дни — ровно четыре даты", () => {
    expect([...loadProductionCalendar(2027).preholidayShortened].sort()).toEqual([
      "2027-02-20",
      "2027-04-30",
      "2027-06-11",
      "2027-11-03",
    ]);
  });

  it("2026: набор сокращённых предпраздничных дней не изменился", () => {
    expect([...loadProductionCalendar(2026).preholidayShortened].sort()).toEqual([
      "2026-04-30",
      "2026-05-08",
      "2026-06-11",
      "2026-11-03",
    ]);
  });

  for (const year of [2026, 2027]) {
    it(`${year}: каждый сокращённый предпраздничный день — рабочий в сетке`, () => {
      const calendar = loadProductionCalendar(year);
      const kindByDate = new Map(
        buildYearGrid(calendar)
          .months.flatMap((month) => month.days)
          .map((day) => [day.date, day.kind]),
      );
      for (const date of calendar.preholidayShortened) {
        expect(kindByDate.get(date), date).toBe("working");
      }
    });
  }

  it("a year without calendar data is reported instead of silently miscalculating", () => {
    const error = captureError(() => loadProductionCalendar(2030));
    expect(error?.message).toContain("2030");
  });
});
