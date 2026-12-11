import { readFileSync } from "node:fs";
import path from "node:path";

export type CalendarData = {
  year: number;
  holidays: string[];
  additionalDaysOff: string[];
  preholidayShortened: string[];
  workingDaysPerMonth: Record<string, number>;
};

/** Текущий год так же, как его видит сервер: по UTC. */
export const currentYear = () => new Date().getUTCFullYear();

export function calendarFor(year: number): CalendarData | null {
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), "data", `calendar-${year}.json`), "utf8")) as CalendarData;
  } catch {
    return null;
  }
}

export function holidaysIn(calendar: CalendarData, start: string, end: string): number {
  return calendar.holidays.filter((date) => date >= start && date <= end).length;
}

export const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, "0")}`;

/** Колонка дня в сетке с понедельника: Пн → 1, Вс → 7. */
export function mondayFirstColumn(date: string): number {
  return ((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
}
