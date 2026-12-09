const AVERAGE_DAYS_PER_MONTH = 29.3;

const round = (value: number) => Math.round(value * 100) / 100;

function assertSalary(salary: number) {
  if (!Number.isFinite(salary) || salary <= 0) {
    throw new Error("Оклад должен быть положительным числом");
  }
}

export function averageDailyEarnings(salary: number): number {
  assertSalary(salary);
  return round(salary / AVERAGE_DAYS_PER_MONTH);
}

export function vacationPay({ salary, paidDays }: { salary: number; paidDays: number }): number {
  return round(averageDailyEarnings(salary) * paidDays);
}
