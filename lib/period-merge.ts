const DAY_MS = 86_400_000;

export type StoredPeriod = { id: string; startDate: Date; endDate: Date };

export type MergeResult = {
  start: Date;
  end: Date;
  /** Периоды, которые поглощены и должны быть удалены. */
  absorbedIds: string[];
};

const nextDay = (date: Date) => new Date(date.getTime() + DAY_MS);

/** «Подряд» — следующий календарный день: выходные и праздники внутри разрыва ничего не значат. */
export function areAdjacent(leftEnd: Date, rightStart: Date): boolean {
  return nextDay(leftEnd).getTime() === rightStart.getTime();
}

/**
 * Склеивает запрошенный Период со всеми смежными — с двух сторон и по цепочке.
 * Возвращает общий диапазон и список поглощённых Периодов; сам ничего не пишет.
 */
export function mergeAdjacentPeriods(existing: StoredPeriod[], target: { start: Date; end: Date }): MergeResult {
  let start = target.start;
  let end = target.end;
  const absorbed = new Set<string>();
  let grew = true;

  while (grew) {
    grew = false;
    for (const period of existing) {
      if (absorbed.has(period.id)) continue;
      const touchesStart = areAdjacent(period.endDate, start);
      const touchesEnd = areAdjacent(end, period.startDate);
      if (!touchesStart && !touchesEnd) continue;

      start = new Date(Math.min(start.getTime(), period.startDate.getTime()));
      end = new Date(Math.max(end.getTime(), period.endDate.getTime()));
      absorbed.add(period.id);
      grew = true;
    }
  }

  return { start, end, absorbedIds: [...absorbed] };
}
