"use client";

import type { YearGrid } from "@/lib/year-grid";
import type { YearStats } from "@/lib/vacation-stats";
import { periodEconomics, rankMonths } from "@/lib/month-economics";
import { formatRub } from "@/lib/money-format";
import { monthName } from "@/lib/month-names";
import { averageDailyEarnings, vacationPay } from "@/lib/vacation-pay";

/** Отрицательная потеря — выгода: знак остаётся, цвет идёт вместе с ним, а не вместо него. */
function Money({ value }: { value: number }) {
  return <span className={value < 0 ? "text-green-700" : undefined}>{formatRub(value)}</span>;
}

export function MoneyPanel({
  salary,
  onSalaryChange,
  salaryValue,
  stats,
  grid,
  holidays,
}: {
  salary: string;
  onSalaryChange: (value: string) => void;
  salaryValue: number;
  stats: YearStats;
  grid: YearGrid;
  holidays: string[];
}) {
  const monthRanking = salaryValue ? rankMonths({ salary: salaryValue, months: grid.months, holidays }) : [];
  const worstMonth = monthRanking[0];
  const salaryError =
    salary !== "" && (!Number.isFinite(salaryValue) || salaryValue <= 0) ? "Оклад должен быть положительным числом" : "";

  const totalLoss = salaryValue
    ? stats.periods.reduce(
        (sum, period) =>
          sum +
          periodEconomics({
            salary: salaryValue,
            period,
            calendar: { year: grid.year, holidays, months: grid.months },
          }).loss,
        0,
      )
    : 0;

  return (
    <section className="mt-4 border p-3">
      <h2 className="font-medium">Оклад</h2>
      <p className="mt-1 text-sm text-neutral-600">
        Введи месячный оклад, чтобы увидеть отпускные. Он остаётся в этом браузере и никуда не отправляется.
      </p>
      <div className="mt-2 flex items-center gap-3">
        <input
          className="border p-2 w-40"
          type="number"
          min={1}
          value={salary}
          onChange={(event) => onSalaryChange(event.target.value)}
          placeholder="Оклад, ₽"
          data-salary
        />
        <span className="text-sm text-neutral-600">
          {salaryError || (salaryValue ? `средний дневной заработок ${formatRub(averageDailyEarnings(salaryValue))}` : "")}
        </span>
      </div>
      {salaryValue ? (
        <div className="mt-2 space-y-1 text-sm">
          {worstMonth ? (
            <p>
              {`Худший месяц для отпуска — ${monthName(worstMonth.month)}: `}
              <Money value={worstMonth.loss} />
              {`. Суммы до налога; после НДФЛ 13% примерно ${formatRub(worstMonth.loss * 0.87)}.`}
            </p>
          ) : null}
          {stats.periods.length > 0 ? (
            <>
              <p>{`Всего отпускных: ${formatRub(vacationPay({ salary: salaryValue, paidDays: stats.paidDays }))}`}</p>
              <p>
                Всего потери: <Money value={totalLoss} />
              </p>
            </>
          ) : (
            <p className="text-neutral-600">Периодов пока нет.</p>
          )}
          <details className="mt-3">
            <summary className="cursor-pointer font-medium">Справочно: если взять отпуск на весь месяц</summary>
            <table className="mt-2 w-full text-sm">
              <thead>
                <tr className="text-left text-neutral-600">
                  <th className="font-medium">Месяц</th>
                  <th className="font-medium">раб. дней</th>
                  <th className="font-medium">отпускные</th>
                  <th className="font-medium">потеря</th>
                </tr>
              </thead>
              <tbody>
                {monthRanking.map((economics) => (
                  <tr key={economics.month} data-month={economics.month}>
                    <td>{monthName(economics.month)}</td>
                    <td>{economics.workingDays}</td>
                    <td>{formatRub(economics.vacationPay)}</td>
                    <td>
                      <Money value={economics.loss} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-neutral-600">
              Отрицательная потеря — выгода: отпускные больше оплаты этих рабочих дней.
            </p>
            <p className="mt-1 text-neutral-600">
              Метод: стоимость рабочего дня = Оклад / рабочие дни месяца, отпускные = Оклад / 29,3 на оплачиваемые дни.
            </p>
          </details>
        </div>
      ) : (
        <p className="mt-2 text-sm text-neutral-600">Введите оклад, чтобы увидеть отпускные и потерю.</p>
      )}
    </section>
  );
}
