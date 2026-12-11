import {
  periodOverlapsYear,
  periodsWithinYears,
  type CalendarLike,
  type CalendarLookup,
  type DateRange,
} from "./vacation-calc";
import { yearVacationStats } from "./vacation-stats";

export type WarningCode = "over-plan" | "no-part-of-14-days" | "pay-three-days-ahead";

export type VacationWarning = { code: WarningCode; message: string };

export type WarningInput = {
  year: number;
  asOf: string;
  profile: { mainVacationDays: number };
  periods: DateRange[];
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
  mainVacationDays: number;
  periods: DateRange[];
  calendars: CalendarLike[];
};

/**
 * Предупреждения для года: Период через границу года попадает в оба года.
 * Право на отпуск и пропущенные годы не оцениваются — это решение работника и работодателя.
 */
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

  return vacationWarnings(
    {
      year: input.year,
      asOf: input.asOf,
      profile: { mainVacationDays: input.mainVacationDays },
      periods: counted.filter((period) => periodOverlapsYear(period, input.year)),
    },
    lookup,
  );
}
