import type { GridDay } from "./year-grid";

/**
 * Подсказка под сеткой: сколько из выделенных дней оплачивается и какие
 * праздничные дни внутри Периода их «съедают».
 */
export function selectionHint(
  days: GridDay[],
  draft: { start: string; end: string },
  holidays: string[],
): string {
  const first = draft.start < draft.end ? draft.start : draft.end;
  const last = draft.start < draft.end ? draft.end : draft.start;
  const selected = days.filter((day) => day.date >= first && day.date <= last);
  const inside = selected.filter((day) => holidays.includes(day.date)).map((day) => day.date);
  if (inside.length === 0) return "";
  return `из ${selected.length} выделенных дней ${selected.length - inside.length} оплачиваются: ${inside.join(", ")} праздничные`;
}
