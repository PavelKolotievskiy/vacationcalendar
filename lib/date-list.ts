const SHORT_MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "нояб", "дек"] as const;

const dayOf = (date: string) => Number(date.slice(8, 10));
const monthOf = (date: string) => Number(date.slice(5, 7)) - 1;

const nextIsoDay = (date: string) => {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
};

/** «1–8 янв, 23 фев, 8 мар»: соседние даты одного месяца сжимаются в диапазон. */
export function formatDateList(dates: string[]): string {
  const sorted = [...new Set(dates)].sort();
  const chunks: string[] = [];
  let index = 0;

  while (index < sorted.length) {
    let end = index;
    while (end + 1 < sorted.length && nextIsoDay(sorted[end]) === sorted[end + 1]) end += 1;
    chunks.push(chunk(sorted[index], sorted[end]));
    index = end + 1;
  }

  return chunks.join(", ");
}

function chunk(start: string, end: string): string {
  if (start === end) return `${dayOf(start)} ${SHORT_MONTHS[monthOf(start)]}`;
  if (monthOf(start) === monthOf(end)) {
    return `${dayOf(start)}–${dayOf(end)} ${SHORT_MONTHS[monthOf(start)]}`;
  }
  return `${dayOf(start)} ${SHORT_MONTHS[monthOf(start)]} – ${dayOf(end)} ${SHORT_MONTHS[monthOf(end)]}`;
}

/** «ДД.ММ» для таблицы Периодов. */
export const shortDate = (date: string) => `${date.slice(8, 10)}.${date.slice(5, 7)}`;
