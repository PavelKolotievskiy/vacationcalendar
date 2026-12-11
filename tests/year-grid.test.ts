import { describe, expect, it } from "vitest";
import { loadProductionCalendar } from "../lib/production-calendar";
import { buildYearGrid, mondayFirstOffset } from "../lib/year-grid";

describe("годовая сетка", () => {
  const grid = buildYearGrid(loadProductionCalendar(2026));

  it("содержит 12 месяцев и все дни месяца", () => {
    expect(grid.months.map((month) => month.month)).toEqual([
      "2026-01","2026-02","2026-03","2026-04","2026-05","2026-06","2026-07","2026-08","2026-09","2026-10","2026-11","2026-12",
    ]);
    expect(grid.months[0].days.length).toBe(31);
  });

  it("январь 2026 различает праздники, перенесённый день отдыха и рабочие дни", () => {
    const january = grid.months[0];
    const kindOf = (date: string) => january.days.find((day) => day.date === date)?.kind;
    expect(kindOf("2026-01-01")).toBe("holiday");
    expect(kindOf("2026-01-03")).toBe("weekend");
    expect(kindOf("2026-01-09")).toBe("transferredDayOff");
    expect(kindOf("2026-01-12")).toBe("working");
    expect(january.workingDays).toBe(15);
  });

  it("помечает сокращённые предпраздничные дни", () => {
    const dayOf = (date: string) => grid.months.flatMap((month) => month.days).find((day) => day.date === date);
    expect(dayOf("2026-04-30")?.shortened).toBe(true);
    expect(dayOf("2026-04-29")?.shortened).toBe(false);
    expect(dayOf("2026-04-30")?.kind).toBe("working");
  });

  it("смещает 1-е число от понедельника: Пн → 0, Вс → 6", () => {
    expect(mondayFirstOffset("2026-03-02")).toBe(0); // понедельник
    expect(mondayFirstOffset("2026-01-01")).toBe(3); // четверг
    expect(mondayFirstOffset("2026-08-01")).toBe(5); // суббота
    expect(mondayFirstOffset("2026-11-01")).toBe(6); // воскресенье
  });
});
