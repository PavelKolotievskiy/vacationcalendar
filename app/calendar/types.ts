import type { GridMonth } from "@/lib/year-grid";

export type Period = { id: string; start: string; end: string };

export type CalendarSource = { year: number; holidays: string[]; additionalDaysOff: string[]; months: GridMonth[] };

export type Profile = { employmentStart: string; mainVacationDays: number; asOf: string };
