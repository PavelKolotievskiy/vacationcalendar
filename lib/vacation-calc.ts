
export type CalendarLike = { year: number; holidays: string[] };

export type CalendarLookup = (year: number) => CalendarLike;

export type DateRange = { start: string; end: string };

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

function eachDay(range: DateRange): Date[] {
  const days: Date[] = [];
  const cursor = new Date(`${range.start}T00:00:00Z`);
  const last = new Date(`${range.end}T00:00:00Z`);
  while (cursor <= last) {
    days.push(new Date(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

function holidaySet(calendars: CalendarLookup, years: number[]): Set<string> {
  const holidays = new Set<string>();
  for (const year of years) {
    for (const date of calendars(year).holidays) holidays.add(date);
  }
  return holidays;
}

export type YearPart = { year: number; start: string; end: string; selectedDays: number; paidDays: number };

/** Период задевает год, даже если начался или закончился в соседнем. */
export function periodOverlapsYear(period: DateRange, year: number): boolean {
  return period.start <= `${year}-12-31` && period.end >= `${year}-01-01`;
}

/** Оставляет Периоды, целиком попадающие в годы, для которых есть календарь. */
export function periodsWithinYears(periods: DateRange[], years: number[]): DateRange[] {
  const known = new Set(years);
  return periods.filter(
    (period) => known.has(Number(period.start.slice(0, 4))) && known.has(Number(period.end.slice(0, 4))),
  );
}

export function splitPeriodByYear(range: DateRange, calendars: CalendarLookup): YearPart[] {
  const days = eachDay(range);
  const parts: YearPart[] = [];
  for (const year of [...new Set(days.map((date) => date.getUTCFullYear()))]) {
    const yearDays = days.filter((date) => date.getUTCFullYear() === year);
    const part = countVacationDays({ start: isoDay(yearDays[0]), end: isoDay(yearDays[yearDays.length - 1]) }, calendars);
    parts.push({ year, start: isoDay(yearDays[0]), end: isoDay(yearDays[yearDays.length - 1]), selectedDays: part.selectedDays, paidDays: part.paidDays });
  }
  return parts;
}

export function countVacationDays(range: DateRange, calendars: CalendarLookup) {
  const days = eachDay(range);
  const years = [...new Set(days.map((date) => date.getUTCFullYear()))];
  const holidays = holidaySet(calendars, years);
  const holidaysInside = days.map(isoDay).filter((date) => holidays.has(date));
  return {
    selectedDays: days.length,
    paidDays: days.length - holidaysInside.length,
    holidaysInside,
  };
}

export type AccrualInput = { employmentStart: string; mainVacationDays: number; asOf: string };

export function accruedVacationDays(input: AccrualInput) {
  const start = new Date(`${input.employmentStart}T00:00:00Z`);
  const asOf = new Date(`${input.asOf}T00:00:00Z`);
  let monthsCompleted =
    (asOf.getUTCFullYear() - start.getUTCFullYear()) * 12 + (asOf.getUTCMonth() - start.getUTCMonth());
  if (asOf.getUTCDate() < start.getUTCDate()) monthsCompleted -= 1;
  const completed = Math.max(0, Math.min(12, monthsCompleted));
  return {
    accruedDays: Math.floor((input.mainVacationDays * completed) / 12),
    mainVacationDays: input.mainVacationDays,
    monthsCompleted: completed,
  };
}
