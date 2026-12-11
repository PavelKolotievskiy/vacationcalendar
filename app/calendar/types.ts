import type { GridMonth } from "@/lib/year-grid";

export type Period = { id: string; start: string; end: string };

export type CalendarHours = { week40: number; week36: number; week24: number };

export type CalendarSource = {
  year: number;
  holidays: string[];
  additionalDaysOff: string[];
  months: GridMonth[];
  transferDecree: string;
  totalWorkingDays: number;
  totalHours: CalendarHours;
  preholidayShortened: string[];
};

export type Profile = { employmentStart: string; mainVacationDays: number; asOf: string };
