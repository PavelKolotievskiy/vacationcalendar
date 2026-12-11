import { describe, expect, it } from "vitest";
import { MONTH_NAMES, monthName } from "../lib/month-names";

describe("monthName", () => {
  it("переводит первый, последний и средний ключ", () => {
    expect(monthName("2026-01")).toBe("Январь");
    expect(monthName("2026-12")).toBe("Декабрь");
    expect(monthName("2027-07")).toBe("Июль");
  });

  it("знает ровно двенадцать названий месяца", () => {
    expect(MONTH_NAMES).toHaveLength(12);
  });

  it.each(["2026-13", "2026-00", "2026-1", "январь", ""])("бросает ошибку на ключе %j", (key) => {
    expect(() => monthName(key)).toThrow(/Unknown month key/);
  });
});
