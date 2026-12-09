import { describe, expect, it } from "vitest";
import { loadProductionCalendar } from "../lib/production-calendar";
import { buildYearGrid } from "../lib/year-grid";
import { periodListCsv, periodListText } from "../lib/export";

const grid2026 = buildYearGrid(loadProductionCalendar(2026));
const periods = [
  { start: "2026-01-01", end: "2026-01-14" },
  { start: "2026-07-06", end: "2026-07-12" },
];

describe("экспорт без денег", () => {
  it("список дней отдаёт даты и оплачиваемые дни", () => {
    const text = periodListText({ year: 2026, periods }, grid2026);
    expect(text).toContain("2026-01-01 - 2026-01-14: выделено 14, оплачивается 6");
    expect(text).toContain("2026-07-06 - 2026-07-12: выделено 7, оплачивается 7");
  });

  it("CSV отдаёт строку на период и рабочие дни затронутых месяцев", () => {
    const lines = periodListCsv({ year: 2026, periods }, grid2026).trim().split("\n");
    expect(lines[0]).toBe("start,end,selectedDays,paidDays,months,workingDays");
    expect(lines[1]).toBe("2026-01-01,2026-01-14,14,6,2026-01,15");
    expect(lines[2]).toBe("2026-07-06,2026-07-12,7,7,2026-07,23");
  });

  it("ни один формат не содержит денежных сумм", () => {
    expect(periodListText({ year: 2026, periods }, grid2026)).not.toMatch(/salary|оклад/i);
    expect(periodListCsv({ year: 2026, periods }, grid2026)).not.toMatch(/salary|оклад/i);
  });
});
