import type { YearGrid } from "@/lib/year-grid";
import { monthName } from "@/lib/month-names";

export function MonthsSummary({ grid }: { grid: YearGrid }) {
  const totalDays = grid.months.reduce((sum, month) => sum + month.days.length, 0);
  const totalWorking = grid.months.reduce((sum, month) => sum + month.workingDays, 0);

  return (
    <section className="border bg-white p-3 text-sm">
      <h2 className="mb-2 font-medium">Рабочие / выходные дни по месяцам</h2>
      <table className="w-full">
        <thead>
          <tr className="text-left text-xs text-neutral-600">
            <th className="font-medium">Месяц</th>
            <th className="text-right font-medium">кал.</th>
            <th className="text-right font-medium">раб.</th>
            <th className="text-right font-medium">вых.</th>
          </tr>
        </thead>
        <tbody>
          {grid.months.map((month) => (
            <tr key={month.month} data-month-summary={month.month}>
              <td>{monthName(month.month)}</td>
              <td className="text-right">{month.days.length}</td>
              <td className="text-right">{month.workingDays}</td>
              <td className="text-right">{month.days.length - month.workingDays}</td>
            </tr>
          ))}
          <tr className="border-t font-medium">
            <td>{`Итого ${grid.year}`}</td>
            <td className="text-right">{totalDays}</td>
            <td className="text-right">{totalWorking}</td>
            <td className="text-right">{totalDays - totalWorking}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
