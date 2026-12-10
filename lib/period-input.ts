export type PeriodInput = { start: string; end: string };

/** Ошибка ввода дат Периода: ответ 400, а не 409 и не текст Prisma. */
export class InvalidPeriodInputError extends Error {}

/** Период пересекается с уже отмеченным: ответ 409. */
export class PeriodOverlapError extends Error {}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Разбирает дату ГГГГ-ММ-ДД без переноса вроде «31 февраля → 3 марта». */
export function parsePeriodDate(value: string): Date | null {
  if (!ISO_DATE.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10) === value ? date : null;
}

export function parsePeriodInput(input: PeriodInput, now = new Date()): { start: Date; end: Date } {
  const start = parsePeriodDate(input.start);
  const end = parsePeriodDate(input.end);
  if (!start || !end) throw new InvalidPeriodInputError("Дата должна быть в формате ГГГГ-ММ-ДД");
  if (start > end) throw new InvalidPeriodInputError("Дата начала позже даты окончания");

  const currentYear = now.getUTCFullYear();
  for (const year of [start.getUTCFullYear(), end.getUTCFullYear()]) {
    if (year < currentYear - 1 || year > currentYear + 1) {
      throw new InvalidPeriodInputError(
        `Периоды можно отмечать только в ${currentYear - 1}–${currentYear + 1} годах`,
      );
    }
  }

  return { start, end };
}
