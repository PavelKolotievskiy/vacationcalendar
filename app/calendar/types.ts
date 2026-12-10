export type Period = { id: string; start: string; end: string };

export type CalendarSource = { year: number; holidays: string[]; additionalDaysOff: string[] };

export type Profile = { employmentStart: string; mainVacationDays: number; asOf: string };
