import { type DateRange } from "./vacation-calc";
import { vacationPay } from "./vacation-pay";
import type { GridDay, GridMonth } from "./year-grid";

export type MonthEconomics = {
  month: string;
  workingDays: number;
  paidDays: number;
  vacationPay: number;
  costOfWorkingDay: number;
  loss: number;
};

const round = (value: number) => Math.round(value * 100) / 100;

export function costOfWorkingDay(salary: number, workingDays: number): number {
  if (!Number.isFinite(salary) || salary <= 0) throw new Error("Оклад должен быть положительным числом");
  if (workingDays <= 0) throw new Error("В месяце нет рабочих дней");
  return round(salary / workingDays);
}

export function monthEconomics({ salary, month, holidays }: { salary: number; month: GridMonth; holidays: string[] }): MonthEconomics {
  const working = month.days.filter((day: GridDay) => day.kind === "working");
  const lastWorkingDay = working[working.length - 1];
  const span = month.days.filter((day: GridDay) => day.date <= lastWorkingDay.date);
  const holidaySet = new Set(holidays);
  const paidDays = span.filter((day: GridDay) => !holidaySet.has(day.date)).length;
  const pay = vacationPay({ salary, paidDays });

  return {
    month: month.month,
    workingDays: month.workingDays,
    paidDays,
    vacationPay: pay,
    costOfWorkingDay: costOfWorkingDay(salary, month.workingDays),
    loss: round(salary - pay),
  };
}

export function rankMonths({ salary, months, holidays }: { salary: number; months: GridMonth[]; holidays: string[] }): MonthEconomics[] {
  return months.map((month) => monthEconomics({ salary, month, holidays })).sort((a, b) => b.loss - a.loss);
}

export type PeriodEconomics = {
  workingDays: number;
  lostSalary: number;
  vacationPay: number;
  loss: number;
};

/**
 * Потеря по конкретному Периоду отпуска: зарплата за рабочие дни, попавшие в Период,
 * минус Отпускные за этот же Период. Период должен лежать внутри одного календарного года.
 */
export function periodEconomics({
  salary,
  period,
  months,
  holidays,
}: {
  salary: number;
  period: DateRange;
  months: GridMonth[];
  holidays: string[];
}): PeriodEconomics {
  if (!Number.isFinite(salary) || salary <= 0) throw new Error("Оклад должен быть положительным числом");
  const holidaySet = new Set(holidays);

  let workingDays = 0;
  let lostSalary = 0;
  let paidDays = 0;

  for (const month of months) {
    const daysInPeriod = month.days.filter((day) => day.date >= period.start && day.date <= period.end);
    if (daysInPeriod.length === 0) continue;

    const working = daysInPeriod.filter((day: GridDay) => day.kind === "working");
    if (working.length > 0) {
      if (month.workingDays <= 0) throw new Error("В месяце нет рабочих дней");
      workingDays += working.length;
      lostSalary += (salary * working.length) / month.workingDays;
    }
    paidDays += daysInPeriod.filter((day: GridDay) => !holidaySet.has(day.date)).length;
  }

  const lost = round(lostSalary);
  const pay = vacationPay({ salary, paidDays });
  return { workingDays, lostSalary: lost, vacationPay: pay, loss: round(lost - pay) };
}
