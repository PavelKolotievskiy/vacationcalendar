export const MONTH_NAMES: readonly string[] = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

const MONTH_KEY = /^\d{4}-(\d{2})$/;

/**
 * «2026-01» → «Январь». Ключ приходит только из `buildYearGrid`, поэтому невалидный ключ —
 * ошибка в коде, а не данные Пользователя: тихий фолбэк вернул бы в интерфейс «2026-13».
 */
export function monthName(key: string): string {
  const match = MONTH_KEY.exec(key);
  const index = match ? Number(match[1]) - 1 : -1;
  const name = index >= 0 && index < MONTH_NAMES.length ? MONTH_NAMES[index] : undefined;
  if (!name) {
    throw new Error(`Unknown month key: ${key}`);
  }
  return name;
}
