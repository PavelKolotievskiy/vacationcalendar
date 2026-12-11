"use client";

import type { YearGrid } from "@/lib/year-grid";
import type { YearStats } from "@/lib/vacation-stats";
import { periodEconomics, rankMonths } from "@/lib/month-economics";
import { monthName } from "@/lib/month-names";
import { formatRub } from "@/lib/money-format";
import { averageDailyEarnings, vacationPay } from "@/lib/vacation-pay";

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
          <p className="font-medium">Отпускные и потеря по каждому Периоду</p>
          <ul className="space-y-1">
            {stats.periods.map((period) => {
              const economics = periodEconomics({
                salary: salaryValue,
                period,
                calendar: { year: grid.year, holidays, months: grid.months },
              });
              return (
                <li key={`pay-${period.start}-${period.end}`} data-period-economics={period.start}>
                  {`${period.start} — ${period.end}: отпускные ${formatRub(economics.vacationPay)}, потеря ${formatRub(economics.loss)}`}
                </li>
              );
            })}
          </ul>
          <p>{`Всего отпускных: ${formatRub(vacationPay({ salary: salaryValue, paidDays: stats.paidDays }))}`}</p>
          <p className="pt-2 font-medium">Если взять отпуск на весь месяц</p>
        </div>
      ) : (
        <p className="mt-2 text-sm text-neutral-600">Без оклада денежные расчёты не показываются.</p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        {monthRanking.map((economics, index) => (
          <div
            key={economics.month}
            data-month={economics.month}
            className={`border p-2 text-sm ${index === 0 ? "border-red-400 bg-red-50" : index >= 9 ? "border-green-400 bg-green-50" : "border-neutral-200"}`}
          >
            <div className="font-medium">{monthName(economics.month)}</div>
            <div>{`рабочих дней: ${economics.workingDays}`}</div>
            <div>{`стоимость рабочего дня: ${formatRub(economics.costOfWorkingDay)}`}</div>
            <div>{`потеря: ${formatRub(economics.loss)}`}</div>
          </div>
        ))}
      </div>
      {worstMonth ? (
        <p className="mt-2 text-sm text-neutral-600">
          Худший месяц {monthName(worstMonth.month)}: потеря {formatRub(worstMonth.loss)}. Суммы до налога; после НДФЛ
          13% примерно {formatRub(worstMonth.loss * 0.87)}. Метод: стоимость рабочего дня = Оклад / рабочие дни месяца,
          отпускные = Оклад / 29,3 на оплачиваемые дни.
        </p>
      ) : null}
    </section>
  );
}
