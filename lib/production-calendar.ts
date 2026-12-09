import { readFileSync } from "node:fs";
import path from "node:path";

export type ProductionCalendar = {
  year: number;
  holidays: string[];
  transferDecree: string;
  transfers: { from: string; to: string }[];
  additionalDaysOff: string[];
  preholidayShortened: string[];
  workingDaysPerMonth: Record<string, number>;
  totalWorkingDays: number;
  totalHours: { week40: number; week36: number; week24: number };
};

export class MissingProductionCalendarError extends Error {
  constructor(year: number) {
    super(`Нет данных производственного календаря на ${year} год`);
    this.name = "MissingProductionCalendarError";
  }
}

export function loadProductionCalendar(year: number): ProductionCalendar {
  const file = path.join(process.cwd(), "data", `calendar-${year}.json`);
  let raw: string;
  try {
    raw = readFileSync(file, "utf8");
  } catch {
    throw new MissingProductionCalendarError(year);
  }
  return JSON.parse(raw) as ProductionCalendar;
}

export function workingDaysInMonth(calendar: ProductionCalendar, month: string): number {
  const days = calendar.workingDaysPerMonth[month];
  if (days === undefined) {
    throw new MissingProductionCalendarError(calendar.year);
  }
  return days;
}
