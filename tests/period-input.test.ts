import { describe, expect, it } from "vitest";
import { InvalidPeriodInputError, parsePeriodDate, parsePeriodInput } from "../lib/period-input";

const now = new Date("2026-09-14T00:00:00Z");

describe("даты Периода", () => {
  it("принимает корректную дату", () => {
    expect(parsePeriodDate("2026-02-28")?.toISOString()).toBe("2026-02-28T00:00:00.000Z");
  });

  it("отклоняет мусор и несуществующие даты", () => {
    for (const value of ["", "abc", "2026-2-01", "2026-13-01", "2026-02-31", "2026-00-10", "01.02.2026"]) {
      expect(parsePeriodDate(value)).toBeNull();
    }
  });

  it("создаёт Период из корректных дат", () => {
    const { start, end } = parsePeriodInput({ start: "2026-07-01", end: "2026-07-14" }, now);
    expect(start.toISOString().slice(0, 10)).toBe("2026-07-01");
    expect(end.toISOString().slice(0, 10)).toBe("2026-07-14");
  });

  it("отклоняет перевёрнутый диапазон", () => {
    expect(() => parsePeriodInput({ start: "2026-07-14", end: "2026-07-01" }, now)).toThrow(InvalidPeriodInputError);
  });

  it("отклоняет годы вне доступных календарей", () => {
    expect(() => parsePeriodInput({ start: "2030-01-01", end: "2030-01-05" }, now)).toThrow(/2025–2027/);
    expect(() => parsePeriodInput({ start: "2024-12-28", end: "2025-01-05" }, now)).toThrow(InvalidPeriodInputError);
  });

  it("разрешает Период через границу года в доступных годах", () => {
    const { start, end } = parsePeriodInput({ start: "2026-12-24", end: "2027-01-12" }, now);
    expect(start.getUTCFullYear()).toBe(2026);
    expect(end.getUTCFullYear()).toBe(2027);
  });
});
