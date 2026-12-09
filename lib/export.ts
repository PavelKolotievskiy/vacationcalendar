import { type DateRange } from "./vacation-calc";
import { yearVacationStats } from "./vacation-stats";
import type { YearGrid } from "./year-grid";

type ExportInput = { year: number; periods: DateRange[] };

function statsFor(input: ExportInput, grid: YearGrid) {
  return yearVacationStats(
    { year: input.year, periods: input.periods },
    (year) => {
      if (year !== grid.year) throw new Error(`Нет данных календаря на ${year} год`);
      return { year: grid.year, holidays: grid.holidays };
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
      (period) => `${period.start} - ${period.end}: выделено ${period.selectedDays}, оплачивается ${period.paidDays}`,
    ),
    `Всего: выделено ${stats.selectedDays}, оплачивается ${stats.paidDays}`,
  ];
  return `${lines.join("\n")}\n`;
}

export function periodListCsv(input: ExportInput, grid: YearGrid): string {
  const stats = statsFor(input, grid);
  const rows = [
    "start,end,selectedDays,paidDays,months,workingDays",
    ...stats.periods.map((period) => {
      const months = monthsTouched(period, grid);
      const workingDays = months.map(
        (month) => grid.months.find((candidate) => candidate.month === month)?.workingDays ?? 0,
      );
      return `${period.start},${period.end},${period.selectedDays},${period.paidDays},${months.join(";")},${workingDays.join(";")}`;
    }),
  ];
  return `${rows.join("\n")}\n`;
}
