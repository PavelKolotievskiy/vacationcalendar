import type { YearGrid } from "@/lib/year-grid";
import type { YearStats } from "@/lib/vacation-stats";
import { formatDateList, shortDate } from "@/lib/date-list";
import { periodEconomics } from "@/lib/month-economics";
import { formatRub } from "@/lib/money-format";

const range = (start: string, end: string) => `${shortDate(start)} — ${shortDate(end)}`;

export function VacationDatesPanel({
  grid,
  stats,
  salaryValue,
  holidays,
}: {
  grid: YearGrid;
  stats: YearStats;
  salaryValue: number;
  holidays: string[];
}) {
  const allDays = grid.months.flatMap((month) => month.days);
  const weekendDays = allDays
    .filter(
      (day) =>
        day.kind === "weekend" &&
        stats.periods.some((period) => day.date >= period.start && day.date <= period.end),
    )
    .map((day) => day.date);
  const holidaysInside = stats.periods.reduce((sum, period) => sum + period.holidaysInside, 0);

  const money = salaryValue
    ? stats.periods.map((period) =>
        periodEconomics({
          salary: salaryValue,
          period,
          calendar: { year: grid.year, holidays, months: grid.months },
        }),
      )
    : [];
  const totalVacationPay = money.reduce((sum, item) => sum + item.vacationPay, 0);
  const totalLoss = money.reduce((sum, item) => sum + item.loss, 0);

  return (
    <section className="rounded-lg border border-card-border bg-white p-4 text-sm shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
      <h2 className="mb-3 text-[15px] font-bold text-ink-strong">Отпуск: периоды и длительность</h2>
      {stats.periods.length === 0 ? (
        <p className="text-muted">Периодов пока нет.</p>
      ) : (
        <>
          <table className="w-full">
            <thead>
              <tr className="border-b border-cal-border text-left text-xs text-muted">
                <th className="pb-1.5 font-medium">{`Период (${grid.year})`}</th>
                <th className="pb-1.5 text-right font-medium">кал. / раб.</th>
                {salaryValue ? (
                  <>
                    <th className="pb-1.5 text-right font-medium">отпускные</th>
                    <th className="pb-1.5 text-right font-medium">потеря</th>
                  </>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {stats.periods.map((period, index) => (
                <tr
                  key={`${period.start}-${period.end}`}
                  data-vacation-period={period.start}
                  className={index < stats.periods.length - 1 ? "border-b border-cal-border" : undefined}
                >
                  <td className="whitespace-nowrap py-1.5 font-semibold text-accent">{range(period.start, period.end)}</td>
                  <td className="py-1.5 text-right">{`${period.selectedDays} / ${period.workingDays}`}</td>
                  {salaryValue ? (
                    <>
                      <td className="py-1.5 text-right">{formatRub(money[index].vacationPay)}</td>
                      <td className="py-1.5 text-right">
                        <span className={money[index].loss < 0 ? "text-green-700" : undefined}>
                          {formatRub(money[index].loss)}
                        </span>
                      </td>
                    </>
                  ) : null}
                </tr>
              ))}
              <tr className="border-t-2 border-ink/10 font-semibold text-ink-strong">
                <td className="py-1.5">Итого за год</td>
                <td className="py-1.5 text-right">{`${stats.selectedDays} / ${stats.workingDays}`}</td>
                {salaryValue ? (
                  <>
                    <td className="py-1.5 text-right">{formatRub(totalVacationPay)}</td>
                    <td className="py-1.5 text-right">
                      <span className={totalLoss < 0 ? "text-green-700" : undefined}>{formatRub(totalLoss)}</span>
                    </td>
                  </>
                ) : null}
              </tr>
            </tbody>
          </table>

          <ul className="mt-3 space-y-1 text-xs leading-5 text-muted">
            <li>{`Календарных дней отпуска — ${stats.selectedDays}`}</li>
            <li>{`Рабочих дней — ${stats.workingDays}`}</li>
            <li>{`Оплачивается — ${stats.paidDays}`}</li>
            {weekendDays.length > 0 ? (
              <li>{`На выходные пришлось ${weekendDays.length} дн.: ${formatDateList(weekendDays)}`}</li>
            ) : null}
            {holidaysInside > 0 ? <li>{`Праздничных дней внутри ${holidaysInside}`}</li> : null}
          </ul>
        </>
      )}
    </section>
  );
}
