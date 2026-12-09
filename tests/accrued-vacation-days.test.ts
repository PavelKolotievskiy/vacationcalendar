import { describe, expect, it } from "vitest";
import { accruedVacationDays } from "../lib/vacation-calc";

describe("накопленные дни отпуска", () => {
  it("полные месяцы Отпускного года дают пропорциональную часть Основного отпуска", () => {
    expect(
      accruedVacationDays({ employmentStart: "2026-01-01", mainVacationDays: 28, asOf: "2026-07-01" }),
    ).toEqual({ accruedDays: 14, mainVacationDays: 28, monthsCompleted: 6 });
  });

  it("11 полных месяцев не дают права на пропорциональное урезание: накопление 25 из 28", () => {
    expect(
      accruedVacationDays({ employmentStart: "2026-01-01", mainVacationDays: 28, asOf: "2026-12-31" }),
    ).toEqual({ accruedDays: 25, mainVacationDays: 28, monthsCompleted: 11 });
  });

  it("Отпускной год отсчитывается от даты трудоустройства, а не от календарного года", () => {
    expect(
      accruedVacationDays({ employmentStart: "2026-03-15", mainVacationDays: 28, asOf: "2027-02-14" }),
    ).toEqual({ accruedDays: 23, mainVacationDays: 28, monthsCompleted: 10 });
    expect(
      accruedVacationDays({ employmentStart: "2026-03-15", mainVacationDays: 28, asOf: "2027-02-15" }),
    ).toEqual({ accruedDays: 25, mainVacationDays: 28, monthsCompleted: 11 });
  });
});
