import { type DateRange } from "./vacation-calc";
import { yearVacationStats } from "./vacation-stats";
import type { YearGrid } from "./year-grid";

type ExportInput = { year: number; periods: DateRange[] };

/** Обрезает Периоды до запрошенного года: через границу года экспорт идёт фрагментами. */
export function periodsInYear(periods: DateRange[], year: number): DateRange[] {
  const firstDay = `${year}-01-01`;
  const lastDay = `${year}-12-31`;
  return periods
    .map((period) => ({
      start: period.start < firstDay ? firstDay : period.start,
      end: period.end > lastDay ? lastDay : period.end,
    }))
    .filter((period) => period.start <= period.end);
}

/** Год из `?year=`: `null`, если параметр не число или вне разумных границ. */
export function exportYearParam(value: string | null, fallback: number): number | null {
  if (value === null || value.trim() === "") return fallback;
  const year = Number(value);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return null;
  return year;
}

function statsFor(input: ExportInput, grid: YearGrid) {
  return yearVacationStats(
    { year: input.year, periods: periodsInYear(input.periods, input.year) },
    (year) => {
      if (year !== grid.year) throw new Error(`Нет данных календаря на ${year} год`);
      return { year: grid.year, holidays: grid.holidays, months: grid.months };
    },
  );
}

function monthsTouched(period: DateRange, grid: YearGrid) {
  return grid.months
    .filter((month) => month.days.some((day) => day.date >= period.start && day.date <= period.end))
    .map((month) => month.month);
}

export function periodListText(input: ExportInput, grid: YearGrid): string {
  const stats = statsFor(input, grid);
  const lines = [
    `Периоды отпуска ${input.year} год`,
    ...stats.periods.map(
      (period) =>
        `${period.start} - ${period.end}: выделено ${period.selectedDays}, рабочих ${period.workingDays}, оплачивается ${period.paidDays}`,
    ),
    `Всего: выделено ${stats.selectedDays}, рабочих ${stats.workingDays}, оплачивается ${stats.paidDays}`,
  ];
  return `${lines.join("\n")}\n`;
}

export function periodListCsv(input: ExportInput, grid: YearGrid): string {
  const stats = statsFor(input, grid);
  const rows = [
    "start,end,selectedDays,workingDays,paidDays,months,monthWorkingDays",
    ...stats.periods.map((period) => {
      const months = monthsTouched(period, grid);
      const monthWorkingDays = months.map(
        (month) => grid.months.find((candidate) => candidate.month === month)?.workingDays ?? 0,
      );
      return `${period.start},${period.end},${period.selectedDays},${period.workingDays},${period.paidDays},${months.join(";")},${monthWorkingDays.join(";")}`;
    }),
  ];
  return `${rows.join("\n")}\n`;
}
