import { type CalendarLookup, splitPeriodByYear, type DateRange } from "./vacation-calc";

export type YearStatsPeriod = {
  start: string;
  end: string;
  selectedDays: number;
  workingDays: number;
  paidDays: number;
  holidaysInside: number;
};

export type YearStats = {
  year: number;
  selectedDays: number;
  workingDays: number;
  paidDays: number;
  periods: YearStatsPeriod[];
};

export function yearVacationStats(input: { year: number; periods: DateRange[] }, calendars: CalendarLookup): YearStats {
  const parts = input.periods
    .flatMap((period) => splitPeriodByYear(period, calendars))
    .filter((part) => part.year === input.year);

  return {
    year: input.year,
    selectedDays: parts.reduce((sum, part) => sum + part.selectedDays, 0),
    workingDays: parts.reduce((sum, part) => sum + part.workingDays, 0),
    paidDays: parts.reduce((sum, part) => sum + part.paidDays, 0),
    periods: parts.map((part) => ({
      start: part.start,
      end: part.end,
      selectedDays: part.selectedDays,
      workingDays: part.workingDays,
      paidDays: part.paidDays,
      holidaysInside: part.selectedDays - part.paidDays,
    })),
  };
}
