import { countPeriodDays, type CalendarLike, type DateRange } from "./vacation-calc";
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

/** Экономика всех месяцев года в календарном порядке: январь → декабрь. */
export function monthlyEconomics({
  salary,
  months,
  holidays,
}: {
  salary: number;
  months: GridMonth[];
  holidays: string[];
}): MonthEconomics[] {
  return months.map((month) => monthEconomics({ salary, month, holidays }));
}

/** Самый дорогой для отпуска месяц: максимум потери, при равенстве — самый ранний по календарю. */
export function worstMonth(months: MonthEconomics[]): MonthEconomics | undefined {
  let worst: MonthEconomics | undefined;
  for (const economics of months) {
    if (!worst || economics.loss > worst.loss || (economics.loss === worst.loss && economics.month < worst.month)) {
      worst = economics;
    }
  }
  return worst;
}

export type PeriodEconomics = {
  selectedDays: number;
  workingDays: number;
  paidDays: number;
  lostSalary: number;
  vacationPay: number;
  loss: number;
};

/**
 * Потеря по конкретному Периоду отпуска: зарплата за рабочие дни, попавшие в Период,
 * минус Отпускные за этот же Период. Период должен лежать внутри одного календарного года.
 * Дни берутся из `countPeriodDays`, чтобы статистика и деньги не разошлись.
 */
export function periodEconomics({
  salary,
  period,
  calendar,
}: {
  salary: number;
  period: DateRange;
  calendar: CalendarLike;
}): PeriodEconomics {
  if (!Number.isFinite(salary) || salary <= 0) throw new Error("Оклад должен быть положительным числом");
  const counts = countPeriodDays(period, () => calendar);

  let lostSalary = 0;
  for (const month of calendar.months) {
    const working = month.days.filter(
      (day) => day.kind === "working" && day.date >= period.start && day.date <= period.end,
    );
    if (working.length === 0) continue;
    if (month.workingDays <= 0) throw new Error("В месяце нет рабочих дней");
    lostSalary += (salary * working.length) / month.workingDays;
  }

  const lost = round(lostSalary);
  const pay = vacationPay({ salary, paidDays: counts.paidDays });
  return {
    selectedDays: counts.selectedDays,
    workingDays: counts.workingDays,
    paidDays: counts.paidDays,
    lostSalary: lost,
    vacationPay: pay,
    loss: round(lost - pay),
  };
}
