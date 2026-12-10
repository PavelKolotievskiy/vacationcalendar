import { describe, expect, it } from "vitest";
import { accruedVacationDays, vacationYearStart } from "../lib/vacation-calc";

describe("накопленные дни отпуска", () => {
  it("полные месяцы Отпускного года дают пропорциональную часть Основного отпуска", () => {
    expect(
      accruedVacationDays({ employmentStart: "2026-01-01", mainVacationDays: 28, asOf: "2026-07-01" }),
    ).toMatchObject({ accruedDays: 14, mainVacationDays: 28, monthsCompleted: 6 });
  });

  it("11 полных месяцев не дают права на пропорциональное урезание: накопление 25 из 28", () => {
    expect(
      accruedVacationDays({ employmentStart: "2026-01-01", mainVacationDays: 28, asOf: "2026-12-31" }),
    ).toMatchObject({ accruedDays: 25, mainVacationDays: 28, monthsCompleted: 11 });
  });

  it("Отпускной год отсчитывается от даты трудоустройства, а не от календарного года", () => {
    expect(
      accruedVacationDays({ employmentStart: "2026-03-15", mainVacationDays: 28, asOf: "2027-02-14" }),
    ).toMatchObject({ accruedDays: 23, mainVacationDays: 28, monthsCompleted: 10 });
    expect(
      accruedVacationDays({ employmentStart: "2026-03-15", mainVacationDays: 28, asOf: "2027-02-15" }),
    ).toMatchObject({ accruedDays: 25, mainVacationDays: 28, monthsCompleted: 11 });
  });

  it("с началом нового Отпускного года счётчик начинается заново", () => {
    expect(
      accruedVacationDays({ employmentStart: "2026-03-15", mainVacationDays: 28, asOf: "2027-06-01" }),
    ).toMatchObject({ accruedDays: 4, monthsCompleted: 2, vacationYearStart: "2027-03-15" });
    expect(
      accruedVacationDays({ employmentStart: "2026-03-15", mainVacationDays: 28, asOf: "2027-03-15" }),
    ).toMatchObject({ accruedDays: 0, monthsCompleted: 0, vacationYearStart: "2027-03-15" });
  });

  it("до даты трудоустройства накоплено ноль", () => {
    expect(
      accruedVacationDays({ employmentStart: "2026-03-15", mainVacationDays: 28, asOf: "2026-03-01" }),
    ).toMatchObject({ accruedDays: 0, monthsCompleted: 0 });
  });

  it("начало Отпускного года — последняя годовщина не позже даты", () => {
    expect(vacationYearStart("2026-03-15", "2026-09-14").toISOString().slice(0, 10)).toBe("2026-03-15");
    expect(vacationYearStart("2026-03-15", "2027-03-14").toISOString().slice(0, 10)).toBe("2026-03-15");
  });
});
