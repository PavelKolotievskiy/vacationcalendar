import { describe, expect, it } from "vitest";
import { loadYearGrid } from "../lib/load-year-grid";
import { exportYearParam, periodListCsv, periodListText } from "../lib/export";

const grid2026 = loadYearGrid(2026);
const periods = [
  { start: "2026-01-01", end: "2026-01-14" },
  { start: "2026-07-06", end: "2026-07-12" },
];

describe("экспорт без денег", () => {
  it("список дней отдаёт даты, рабочие и оплачиваемые дни", () => {
    const text = periodListText({ year: 2026, periods }, grid2026);
    expect(text).toContain("2026-01-01 - 2026-01-14: выделено 14, рабочих 3, оплачивается 6");
    expect(text).toContain("2026-07-06 - 2026-07-12: выделено 7, рабочих 5, оплачивается 7");
    expect(text).toContain("Всего: выделено 21, рабочих 8, оплачивается 13");
  });

  it("CSV отдаёт строку на период, рабочие дни Периода и рабочие дни затронутых месяцев", () => {
    const lines = periodListCsv({ year: 2026, periods }, grid2026).trim().split("\n");
    expect(lines[0]).toBe("start,end,selectedDays,workingDays,paidDays,months,monthWorkingDays");
    expect(lines[1]).toBe("2026-01-01,2026-01-14,14,3,6,2026-01,15");
    expect(lines[2]).toBe("2026-07-06,2026-07-12,7,5,7,2026-07,23");
  });

  it("ни один формат не содержит денежных сумм", () => {
    expect(periodListText({ year: 2026, periods }, grid2026)).not.toMatch(/salary|оклад/i);
    expect(periodListCsv({ year: 2026, periods }, grid2026)).not.toMatch(/salary|оклад/i);
  });

  it("Период через границу года экспортируется фрагментом своего года", () => {
    const grid2027 = loadYearGrid(2027);
    const crossYear = [{ start: "2026-12-24", end: "2027-01-12" }];

    expect(periodListText({ year: 2026, periods: crossYear }, grid2026)).toContain(
      "2026-12-24 - 2026-12-31: выделено 8, рабочих 5, оплачивается 8",
    );
    expect(periodListText({ year: 2027, periods: crossYear }, grid2027)).toContain(
      "2027-01-01 - 2027-01-12: выделено 12, рабочих 2, оплачивается 4",
    );
  });

  it("Периоды других лет в экспорт года не попадают", () => {
    const text = periodListText({ year: 2026, periods: [{ start: "2027-07-01", end: "2027-07-14" }] }, grid2026);
    expect(text).toContain("Всего: выделено 0, рабочих 0, оплачивается 0");
  });

  it("год из query: пусто — текущий, мусор — null", () => {
    expect(exportYearParam(null, 2026)).toBe(2026);
    expect(exportYearParam("", 2026)).toBe(2026);
    expect(exportYearParam("2027", 2026)).toBe(2027);
    expect(exportYearParam("abc", 2026)).toBeNull();
    expect(exportYearParam("1999", 2026)).toBeNull();
    expect(exportYearParam("2026.5", 2026)).toBeNull();
  });
});
