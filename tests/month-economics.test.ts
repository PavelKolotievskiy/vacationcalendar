import { describe, expect, it } from "vitest";
import { loadProductionCalendar } from "../lib/production-calendar";
import { buildYearGrid } from "../lib/year-grid";
import { monthEconomics, periodEconomics, rankMonths } from "../lib/month-economics";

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

  it("рейтинг месяцев ставит невыгодные месяцы первыми", () => {
    const ranked = rankMonths({ salary: 100_000, months: grid2026.months, holidays: calendar2026.holidays });
    expect(ranked[0].month).toBe("2026-01");
    expect(ranked[ranked.length - 1].loss).toBeLessThan(ranked[0].loss);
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
