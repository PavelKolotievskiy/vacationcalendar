import type { YearGrid } from "@/lib/year-grid";
import { monthName } from "@/lib/month-names";

export function MonthsSummary({ grid }: { grid: YearGrid }) {
  const totalDays = grid.months.reduce((sum, month) => sum + month.days.length, 0);
  const totalWorking = grid.months.reduce((sum, month) => sum + month.workingDays, 0);

  return (
    <section className="rounded-lg border border-card-border bg-white p-4 text-sm shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
      <h2 className="mb-3 text-[15px] font-bold text-ink-strong">Рабочие / выходные дни по месяцам</h2>
      <table className="w-full">
        <thead>
          <tr className="border-b border-cal-border text-left text-xs text-muted">
            <th className="pb-1.5 font-medium">Месяц</th>
            <th className="pb-1.5 text-right font-medium">кал.</th>
            <th className="pb-1.5 text-right font-medium">раб.</th>
            <th className="pb-1.5 text-right font-medium">вых.</th>
          </tr>
        </thead>
        <tbody>
          {grid.months.map((month) => (
            <tr key={month.month} data-month-summary={month.month} className="text-[13px]">
              <td className="py-1">{monthName(month.month)}</td>
              <td className="py-1 text-right">{month.days.length}</td>
              <td className="py-1 text-right">{month.workingDays}</td>
              <td className="py-1 text-right">{month.days.length - month.workingDays}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-ink/10 font-semibold text-ink-strong">
            <td className="py-1.5">{`Итого ${grid.year}`}</td>
            <td className="py-1.5 text-right">{totalDays}</td>
            <td className="py-1.5 text-right">{totalWorking}</td>
            <td className="py-1.5 text-right">{totalDays - totalWorking}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
