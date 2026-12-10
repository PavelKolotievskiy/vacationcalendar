import {
  periodOverlapsYear,
  periodsWithinYears,
  type CalendarLike,
  type CalendarLookup,
  type DateRange,
} from "./vacation-calc";
import { yearVacationStats } from "./vacation-stats";

export type WarningCode =
  | "over-plan"
  | "no-part-of-14-days"
  | "first-vacation-before-six-months"
  | "two-years-without-vacation"
  | "pay-three-days-ahead";

export type VacationWarning = { code: WarningCode; message: string };

export type WarningInput = {
  year: number;
  asOf: string;
  profile: { employmentStart: string; mainVacationDays: number };
  periods: DateRange[];
  previousYearPeriods?: DateRange[];
};

const MIN_PART_DAYS = 14;

const daysBetween = (from: string, to: string) =>
  Math.round((new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 86_400_000);

export function vacationWarnings(input: WarningInput, calendars: CalendarLookup): VacationWarning[] {
  const warnings: VacationWarning[] = [];
  const stats = yearVacationStats({ year: input.year, periods: input.periods }, calendars);
  if (stats.selectedDays > input.profile.mainVacationDays) {
    warnings.push({
      code: "over-plan",
      message: `Отмечено ${stats.selectedDays} дней, это больше длины основного отпуска ${input.profile.mainVacationDays} дней`,
    });
  }

  if (input.periods.length > 1 && !input.periods.some((period) => daysBetween(period.start, period.end) + 1 >= MIN_PART_DAYS)) {
    warnings.push({
      code: "no-part-of-14-days",
      message: "Хотя бы одна часть отпуска должна быть не короче 14 календарных дней",
    });
  }

  const sixMonthsAfterStart = new Date(`${input.profile.employmentStart}T00:00:00Z`);
  sixMonthsAfterStart.setUTCMonth(sixMonthsAfterStart.getUTCMonth() + 6);

  for (const period of input.periods) {
    if (new Date(`${period.start}T00:00:00Z`) < sixMonthsAfterStart) {
      warnings.push({
        code: "first-vacation-before-six-months",
        message: `${period.start}: отпуск начинается раньше 6 месяцев непрерывной работы после даты трудоустройства`,
      });
      break;
    }
  }

  const previousYearStart = `${input.year - 1}-01-01`;
  const workedThroughPreviousYear = input.profile.employmentStart <= previousYearStart;
  if (workedThroughPreviousYear && input.previousYearPeriods !== undefined && input.previousYearPeriods.length === 0) {
    warnings.push({
      code: "two-years-without-vacation",
      message: `В ${input.year - 1} году нет ни одного периода отпуска: два года без отпуска запрещены`,
    });
  }

  for (const period of input.periods) {
    if (period.start > input.asOf) {
      warnings.push({
        code: "pay-three-days-ahead",
        message: `${period.start}: отпускные должны быть выплачены не позднее чем за 3 дня до начала`,
      });
    }
  }

  return warnings;
}

export type YearWarningsInput = {
  year: number;
  asOf: string;
  employmentStart: string;
  mainVacationDays: number;
  periods: DateRange[];
  calendars: CalendarLike[];
};

/** Предупреждения для года: Период через границу года попадает в оба года. */
export function yearWarnings(input: YearWarningsInput): VacationWarning[] {
  const lookup: CalendarLookup = (candidateYear) => {
    const calendar = input.calendars.find((candidate) => candidate.year === candidateYear);
    if (!calendar) throw new Error(`Нет данных календаря на ${candidateYear} год`);
    return calendar;
  };
  const counted = periodsWithinYears(
    input.periods,
    input.calendars.map((calendar) => calendar.year),
  );
  const inYear = (candidateYear: number) => counted.filter((period) => periodOverlapsYear(period, candidateYear));

  return vacationWarnings(
    {
      year: input.year,
      asOf: input.asOf,
      profile: { employmentStart: input.employmentStart, mainVacationDays: input.mainVacationDays },
      periods: inYear(input.year),
      previousYearPeriods: inYear(input.year - 1),
    },
    lookup,
  );
}
