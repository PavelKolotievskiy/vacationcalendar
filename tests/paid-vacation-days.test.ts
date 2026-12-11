import { describe, expect, it } from "vitest";
import { loadYearGrid } from "../lib/load-year-grid";
import { countPeriodDays } from "../lib/vacation-calc";

describe("дни Периода отпуска", () => {
  it("считает календарные, рабочие и оплачиваемые дни: 01.01.2026-14.01.2026", () => {
    const result = countPeriodDays({ start: "2026-01-01", end: "2026-01-14" }, loadYearGrid);
    expect(result.selectedDays).toBe(14);
    expect(result.workingDays).toBe(3);
    expect(result.paidDays).toBe(6);
    expect(result.holidaysInside).toEqual([
      "2026-01-01",
      "2026-01-02",
      "2026-01-03",
      "2026-01-04",
      "2026-01-05",
      "2026-01-06",
      "2026-01-07",
      "2026-01-08",
    ]);
  });

  it("обычные выходные внутри Периода рабочими не становятся: 02.08.2027-15.08.2027", () => {
    const result = countPeriodDays({ start: "2027-08-02", end: "2027-08-15" }, loadYearGrid);
    expect(result.selectedDays).toBe(14);
    expect(result.workingDays).toBe(10);
    expect(result.paidDays).toBe(14);
  });

  it("рабочая суббота считается рабочей, а её перенесённый выходной — нет", () => {
    const result = countPeriodDays({ start: "2027-02-20", end: "2027-02-22" }, loadYearGrid);
    expect(result.selectedDays).toBe(3);
    expect(result.workingDays).toBe(1);
  });
});
