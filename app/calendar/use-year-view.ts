"use client";

import { useCallback, useMemo } from "react";
import { periodsWithinYears } from "@/lib/vacation-calc";
import { yearVacationStats, type YearStats } from "@/lib/vacation-stats";
import { yearWarnings, type VacationWarning } from "@/lib/vacation-warnings";
import type { CalendarSource, Period, Profile } from "./types";

export type YearView = {
  warnings: VacationWarning[];
  countedPeriods: { start: string; end: string }[];
  stats: YearStats;
  holidays: string[];
};

/** Всё, что считается из Периодов для выбранного года: предупреждения, статистика, праздники. */
export function useYearView({
  year,
  periods,
  calendars,
  profile,
}: {
  year: number;
  periods: Period[];
  calendars: CalendarSource[];
  profile: Profile;
}): YearView {
  const calendar = calendars.find((candidate) => candidate.year === year);

  const lookupCalendar = useCallback(
    (candidateYear: number) => {
      const found = calendars.find((candidate) => candidate.year === candidateYear);
      if (!found) throw new Error(`Нет данных календаря на ${candidateYear} год`);
      return found;
    },
    [calendars],
  );

  const warnings = useMemo(
    () =>
      yearWarnings({
        year,
        asOf: profile.asOf,
        employmentStart: profile.employmentStart,
        mainVacationDays: profile.mainVacationDays,
        periods,
        calendars,
      }),
    [year, profile, periods, calendars],
  );

  const countedPeriods = useMemo(
    () =>
      periodsWithinYears(
        periods.map((period) => ({ start: period.start, end: period.end })),
        calendars.map((candidate) => candidate.year),
      ),
    [periods, calendars],
  );

  const stats = useMemo(
    () =>
      calendar
        ? yearVacationStats({ year, periods: countedPeriods }, lookupCalendar)
        : { year, selectedDays: 0, workingDays: 0, paidDays: 0, periods: [] },
    [calendar, year, countedPeriods, lookupCalendar],
  );

  return { warnings, countedPeriods, stats, holidays: calendar?.holidays ?? [] };
}
