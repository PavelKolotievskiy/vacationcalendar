import { describe, expect, it } from "vitest";
import { loadProductionCalendar } from "../lib/production-calendar";
import { splitPeriodByYear } from "../lib/vacation-calc";

describe("Период отпуска через границу года", () => {
  it("24.12.2026-12.01.2027 остаётся одним Периодом и раскладывается по годам", () => {
    const parts = splitPeriodByYear({ start: "2026-12-24", end: "2027-01-12" }, loadProductionCalendar);
    expect(parts.map((part) => part.year)).toEqual([2026, 2027]);
    expect(parts[0]).toMatchObject({ start: "2026-12-24", end: "2026-12-31", selectedDays: 8, paidDays: 8 });
    expect(parts[1]).toMatchObject({ start: "2027-01-01", end: "2027-01-12", selectedDays: 12, paidDays: 4 });
  });
});
