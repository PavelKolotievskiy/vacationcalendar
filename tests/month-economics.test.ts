import { describe, expect, it } from "vitest";
import { loadProductionCalendar } from "../lib/production-calendar";
import { buildYearGrid } from "../lib/year-grid";
import { loadYearGrid } from "../lib/load-year-grid";
import { monthEconomics, monthlyEconomics, periodEconomics, worstMonth } from "../lib/month-economics";

const calendar2026 = loadProductionCalendar(2026);
const grid2026 = buildYearGrid(calendar2026);
const january = grid2026.months[0];
const july = grid2026.months.find((month) => month.month === "2026-07")!;

const calendar2026Like = { year: 2026, holidays: calendar2026.holidays, months: grid2026.months };

describe("экономика месяца", () => {
  it("стоимость рабочего дня = Оклад / рабочие дни месяца", () => {
    expect(monthEconomics({ salary: 100_000, month: january, holidays: calendar2026.holidays }).costOfWorkingDay).toBe(6666.67);
    expect(monthEconomics({ salary: 100_000, month: july, holidays: calendar2026.holidays }).costOfWorkingDay).toBe(4347.83);
  });

  it("отпуск, закрывающий рабочие дни месяца, показывает потерю", () => {
    const januaryEconomics = monthEconomics({ salary: 100_000, month: january, holidays: calendar2026.holidays });
    expect(januaryEconomics.workingDays).toBe(15);
    expect(januaryEconomics.paidDays).toBe(22);
    expect(januaryEconomics.vacationPay).toBe(75085.34);
    expect(januaryEconomics.loss).toBe(24914.66);
  });

  it("месяцы идут календарём: январь → декабрь", () => {
    const expected2026 = Array.from({ length: 12 }, (_, index) => `2026-${String(index + 1).padStart(2, "0")}`);
    const expected2027 = Array.from({ length: 12 }, (_, index) => `2027-${String(index + 1).padStart(2, "0")}`);
    expect(grid2026.months.map((month) => month.month)).toEqual(expected2026);
    expect(loadYearGrid(2027).months.map((month) => month.month)).toEqual(expected2027);
  });

  it("худший месяц — максимум потери", () => {
    const worst = worstMonth(monthlyEconomics({ salary: 100_000, months: grid2026.months, holidays: calendar2026.holidays }));
    expect(worst?.month).toBe("2026-01");
    expect(worst?.loss).toBe(24914.66);
  });

  it("при равных потерях худшим считается самый ранний месяц, в любом порядке", () => {
    const tied = ["2026-03", "2026-04", "2026-09"].map((key) => grid2026.months.find((month) => month.month === key)!);
    const forwards = worstMonth(monthlyEconomics({ salary: 100_000, months: tied, holidays: calendar2026.holidays }));
    const backwards = worstMonth(monthlyEconomics({ salary: 100_000, months: [...tied].reverse(), holidays: calendar2026.holidays }));
    expect(forwards?.month).toBe("2026-03");
    expect(backwards?.month).toBe("2026-03");
  });

  it("без месяцев худшего месяца нет", () => {
    expect(worstMonth([])).toBeUndefined();
  });
});

describe("потеря по Периоду", () => {
  const economicsFor = (start: string, end: string) =>
    periodEconomics({ salary: 100_000, period: { start, end }, calendar: calendar2026Like });

  it("считает зарплату только за рабочие дни, попавшие в Период", () => {
    const july = economicsFor("2026-07-01", "2026-07-14");
    expect(july.selectedDays).toBe(14);
    expect(july.workingDays).toBe(10);
    expect(july.paidDays).toBe(14);
    expect(july.vacationPay).toBe(47781.58);
    expect(july.loss).toBe(-4303.32);
  });

  it("январский Период из праздников почти не теряет", () => {
    const january = economicsFor("2026-01-01", "2026-01-14");
    expect(january.workingDays).toBe(3);
    expect(january.paidDays).toBe(6);
    expect(january.loss).toBe(-477.82);
  });

  it("январский Период из рабочих дней теряет заметно больше месячной оценки", () => {
    const january = economicsFor("2026-01-12", "2026-01-25");
    expect(january.workingDays).toBe(10);
    expect(january.loss).toBe(18885.09);
  });

  it("рабочие дни Периода приходят из того же подсчёта, что и статистика", () => {
    const july = economicsFor("2026-07-01", "2026-07-14");
    expect(july.workingDays).toBe(10);
    expect(july.selectedDays).toBe(14);
  });
});
