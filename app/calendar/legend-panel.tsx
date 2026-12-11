import { formatDateList } from "@/lib/date-list";

const SWATCHES = [
  { label: "рабочий день", className: "border-cal-border bg-cal-cell" },
  { label: "выходной день (суббота или воскресенье)", className: "border-cal-border bg-weekend" },
  { label: "праздник или перенесённый выходной", className: "border-cal-border bg-holiday" },
  { label: "сокращённый на 1 ч предпраздничный день", className: "border-cal-border bg-shortened" },
  {
    label: "отпуск",
    className:
      "border-vacation-line bg-[repeating-linear-gradient(45deg,#d3e4f6_0,#d3e4f6_4px,#98b8e9_4px,#98b8e9_8px)]",
  },
];

/** Сокращённый день на выходном проговаривается: иначе `*` на субботе читается как ошибка. */
function shortenedLabel(date: string): string {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  if (weekday === 6) return `${formatDateList([date])} (рабочая суббота)`;
  if (weekday === 0) return `${formatDateList([date])} (рабочее воскресенье)`;
  return formatDateList([date]);
}

export function LegendPanel({
  holidays,
  additionalDaysOff,
  preholidayShortened,
}: {
  holidays: string[];
  additionalDaysOff: string[];
  preholidayShortened: string[];
}) {
  return (
    <section className="rounded-lg border border-card-border bg-white p-4 text-sm shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
      <h2 className="mb-3 text-[15px] font-bold text-ink-strong">Обозначения</h2>
      <ul className="space-y-1.5 text-xs leading-5">
        {SWATCHES.map((swatch) => (
          <li key={swatch.label} className="flex items-center gap-2.5">
            <span aria-hidden="true" className={`inline-block h-5 w-5 shrink-0 rounded-[3px] border ${swatch.className}`} />
            {swatch.label}
          </li>
        ))}
      </ul>
      <div className="mt-3 space-y-1 text-xs leading-5 text-muted">
        {holidays.length > 0 ? <p>{`Праздники: ${formatDateList(holidays)}`}</p> : null}
        {additionalDaysOff.length > 0 ? <p>{`Выходные по переносу: ${formatDateList(additionalDaysOff)}`}</p> : null}
        {preholidayShortened.length > 0 ? (
          <p>{`Сокращённые дни: ${preholidayShortened.map((date) => shortenedLabel(date)).join(", ")}`}</p>
        ) : null}
      </div>
    </section>
  );
}
