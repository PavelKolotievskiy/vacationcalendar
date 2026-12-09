import { type CalendarLookup, splitPeriodByYear, type DateRange } from "./vacation-calc";

export type YearStats = {
  year: number;
  selectedDays: number;
  paidDays: number;
  periods: { start: string; end: string; selectedDays: number; paidDays: number; holidaysInside: number }[];
};

export function yearVacationStats(input: { year: number; periods: DateRange[] }, calendars: CalendarLookup): YearStats {
  const parts = input.periods
    .flatMap((period) => splitPeriodByYear(period, calendars))
    .filter((part) => part.year === input.year);

  return {
    year: input.year,
    selectedDays: parts.reduce((sum, part) => sum + part.selectedDays, 0),
    paidDays: parts.reduce((sum, part) => sum + part.paidDays, 0),
    periods: parts.map((part) => ({
      start: part.start,
      end: part.end,
      selectedDays: part.selectedDays,
      paidDays: part.paidDays,
      holidaysInside: part.selectedDays - part.paidDays,
    })),
  };
}
