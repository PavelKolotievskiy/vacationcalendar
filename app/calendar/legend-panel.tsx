import { formatDateList } from "@/lib/date-list";

const SWATCHES = [
  { label: "рабочий день", className: "border-neutral-300 bg-white" },
  { label: "выходной день (суббота или воскресенье)", className: "border-neutral-200 bg-[#dfe6f0]" },
  { label: "праздник или перенесённый выходной", className: "border-[#e0a3af] bg-[#f8d5db]" },
  { label: "сокращённый на 1 ч предпраздничный день", className: "border-[#e0c98a] bg-[#fdf0c8]" },
  {
    label: "отпуск",
    className:
      "border-blue-700 bg-[repeating-linear-gradient(45deg,#bfdbfe_0,#bfdbfe_4px,#93c5fd_4px,#93c5fd_8px)]",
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
    <section className="border bg-white p-3 text-sm">
      <h2 className="mb-2 font-medium">Обозначения</h2>
      <ul className="space-y-1 text-xs">
        {SWATCHES.map((swatch) => (
          <li key={swatch.label} className="flex items-center gap-2">
            <span aria-hidden="true" className={`inline-block h-4 w-4 border ${swatch.className}`} />
            {swatch.label}
          </li>
        ))}
      </ul>
      <div className="mt-2 space-y-1 text-xs text-neutral-700">
        {holidays.length > 0 ? <p>{`Праздники: ${formatDateList(holidays)}`}</p> : null}
        {additionalDaysOff.length > 0 ? <p>{`Выходные по переносу: ${formatDateList(additionalDaysOff)}`}</p> : null}
        {preholidayShortened.length > 0 ? (
          <p>{`Сокращённые дни: ${preholidayShortened.map((date) => shortenedLabel(date)).join(", ")}`}</p>
        ) : null}
      </div>
    </section>
  );
}
