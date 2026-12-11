import type { YearStats } from "@/lib/vacation-stats";
import type { YearGrid } from "@/lib/year-grid";

export function YearStatsPanel({
  grid,
  stats,
  selectionHint,
}: {
  grid: YearGrid;
  stats: YearStats;
  selectionHint: string;
}) {
  return (
    <section className="mt-4 border p-3">
      <h2 className="font-medium">Статистика {grid.year} года</h2>
      <p className="mt-1">{`Выделено ${stats.selectedDays} кал. / ${stats.workingDays} раб. дней`}</p>
      <p className="text-sm text-neutral-600">{`Оплачивается — ${stats.paidDays}`}</p>
      {stats.periods.length > 0 ? (
        <ul className="mt-2 space-y-1 text-sm">
          {stats.periods.map((period) => (
            <li key={`${period.start}-${period.end}`}>
              {`${period.start} — ${period.end}: ${period.selectedDays} кал. / ${period.workingDays} раб.${
                period.holidaysInside > 0 ? `, праздничных дней внутри ${period.holidaysInside}` : ""
              }`}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-neutral-600">Периодов отпуска пока нет.</p>
      )}
      {selectionHint ? <p className="mt-2 text-sm text-blue-700">{selectionHint}</p> : null}
    </section>
  );
}
