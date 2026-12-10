import { type ProductionCalendar } from "./production-calendar";

export type DayKind = "working" | "weekend" | "holiday" | "transferredDayOff";

export type GridDay = { date: string; dayOfMonth: number; kind: DayKind };

export type GridMonth = { month: string; workingDays: number; days: GridDay[] };

export type YearGrid = { year: number; holidays: string[]; additionalDaysOff: string[]; months: GridMonth[] };

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

export const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"] as const;

/** Смещение 1-го числа месяца от понедельника: Пн → 0, Вс → 6. */
export function mondayFirstOffset(date: string): number {
  return (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
}

function monthDays(year: number, month: number): string[] {
  const days: string[] = [];
  const cursor = new Date(Date.UTC(year, month - 1, 1));
  while (cursor.getUTCMonth() === month - 1) {
    days.push(isoDay(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

export function buildYearGrid(calendar: ProductionCalendar): YearGrid {
  const holidays = new Set(calendar.holidays);
  const transferred = new Set(calendar.additionalDaysOff);
  const months: GridMonth[] = [];

  for (let month = 1; month <= 12; month += 1) {
    const key = `${calendar.year}-${String(month).padStart(2, "0")}`;
    const days = monthDays(calendar.year, month).map((date) => {
      const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
      const kind: DayKind =
        weekday === 0 || weekday === 6
          ? "weekend"
          : holidays.has(date)
            ? "holiday"
            : transferred.has(date)
              ? "transferredDayOff"
              : "working";
      return { date, dayOfMonth: Number(date.slice(8)), kind };
    });
    months.push({ month: key, workingDays: calendar.workingDaysPerMonth[key], days });
  }

  return { year: calendar.year, holidays: [...holidays], additionalDaysOff: [...transferred], months };
}
