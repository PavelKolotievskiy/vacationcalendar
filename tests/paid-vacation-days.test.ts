import { describe, expect, it } from "vitest";
import { loadProductionCalendar } from "../lib/production-calendar";
import { countVacationDays } from "../lib/vacation-calc";

describe("оплачиваемые дни Периода отпуска", () => {
  it("исключает праздничные дни, но оставляет выходные: 01.01.2026-14.01.2026", () => {
    const result = countVacationDays(
      { start: "2026-01-01", end: "2026-01-14" },
      loadProductionCalendar,
    );
    expect(result.selectedDays).toBe(14);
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
});
