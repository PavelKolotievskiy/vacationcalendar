import { describe, expect, it } from "vitest";
import { averageDailyEarnings, vacationPay } from "../lib/vacation-pay";

describe("расчёт отпускных", () => {
  it("средний дневной заработок = Оклад / 29,3", () => {
    expect(averageDailyEarnings(100_000)).toBe(3412.97);
  });

  it("отпускные = средний дневной заработок на оплачиваемые дни", () => {
    expect(vacationPay({ salary: 100_000, paidDays: 7 })).toBe(23890.79);
    expect(vacationPay({ salary: 100_000, paidDays: 14 })).toBe(47781.58);
  });

  it("ошибочный Оклад не даёт NaN", () => {
    expect(() => averageDailyEarnings(0)).toThrow("Оклад должен быть положительным числом");
    expect(() => vacationPay({ salary: Number.NaN, paidDays: 7 })).toThrow("Оклад должен быть положительным числом");
  });
});
