import { describe, expect, it } from "vitest";
import { loadProductionCalendar } from "../lib/production-calendar";
import { vacationWarnings, yearWarnings } from "../lib/vacation-warnings";

const profile = { employmentStart: "2026-01-01", mainVacationDays: 28 };
const calendars = [loadProductionCalendar(2026), loadProductionCalendar(2027)];

describe("предупреждения правил ТК РФ", () => {
  it("перебор дней года предупреждает, но не блокирует", () => {
    const warnings = vacationWarnings(
      { year: 2026, asOf: "2026-09-14", profile, periods: [{ start: "2026-01-01", end: "2026-01-14" }, { start: "2026-07-01", end: "2026-07-31" }] },
      loadProductionCalendar,
    );
    expect(warnings.map((w) => w.code)).toContain("over-plan");
  });

  it("разделение отпуска без части от 14 дней предупреждает", () => {
    const warnings = vacationWarnings(
      { year: 2026, asOf: "2026-09-14", profile, periods: [{ start: "2026-07-01", end: "2026-07-10" }, { start: "2026-08-01", end: "2026-08-13" }] },
      loadProductionCalendar,
    );
    expect(warnings.map((w) => w.code)).toContain("no-part-of-14-days");
  });

  it("отпуск раньше 6 месяцев непрерывной работы предупреждает", () => {
    const warnings = vacationWarnings(
      { year: 2026, asOf: "2026-09-14", profile: { ...profile, employmentStart: "2026-05-01" }, periods: [{ start: "2026-07-01", end: "2026-07-20" }] },
      loadProductionCalendar,
    );
    expect(warnings.map((w) => w.code)).toContain("first-vacation-before-six-months");
  });

  it("пропущенный Отпускной год предупреждает о запрете двух лет без отпуска", () => {
    const warnings = vacationWarnings(
      { year: 2027, asOf: "2027-09-14", profile: { ...profile, employmentStart: "2025-01-01" }, periods: [{ start: "2027-07-01", end: "2027-07-20" }], previousYearPeriods: [] },
      loadProductionCalendar,
    );
    expect(warnings.map((w) => w.code)).toContain("two-years-without-vacation");
  });

  it("новый Пользователь не получает предупреждения за год до трудоустройства", () => {
    const warnings = vacationWarnings(
      { year: 2026, asOf: "2026-09-14", profile: { ...profile, employmentStart: "2026-01-01" }, periods: [], previousYearPeriods: [] },
      loadProductionCalendar,
    );
    expect(warnings.map((w) => w.code)).not.toContain("two-years-without-vacation");
  });

  it("Пользователь, отработавший прошлый год целиком, предупреждается о годе без отпуска", () => {
    const warnings = vacationWarnings(
      { year: 2026, asOf: "2026-09-14", profile: { ...profile, employmentStart: "2024-03-15" }, periods: [], previousYearPeriods: [] },
      loadProductionCalendar,
    );
    expect(warnings.map((w) => w.code)).toContain("two-years-without-vacation");
  });

  it("напоминание о выплате не позднее чем за 3 дня до начала", () => {
    const warnings = vacationWarnings(
      { year: 2026, asOf: "2026-09-14", profile, periods: [{ start: "2026-10-01", end: "2026-10-14" }] },
      loadProductionCalendar,
    );
    expect(warnings.map((w) => w.code)).toContain("pay-three-days-ahead");
  });

  it("обычный отпуск в норме не даёт предупреждений", () => {
    const warnings = vacationWarnings(
      { year: 2026, asOf: "2026-09-14", profile, periods: [{ start: "2026-07-01", end: "2026-07-28" }], previousYearPeriods: [{ start: "2025-08-01", end: "2025-08-14" }] },
      loadProductionCalendar,
    );
    expect(warnings).toEqual([]);
  });
});

describe("предупреждения по году", () => {
  it("Период через границу года засчитывается и прошлому году", () => {
    const warnings = yearWarnings({
      year: 2027,
      asOf: "2027-06-01",
      employmentStart: "2025-01-01",
      mainVacationDays: 28,
      periods: [{ start: "2026-12-28", end: "2027-01-05" }],
      calendars,
    });
    expect(warnings.map((warning) => warning.code)).not.toContain("two-years-without-vacation");
  });

  it("Период, начавшийся в прошлом году, виден и в текущем", () => {
    const warnings = yearWarnings({
      year: 2027,
      asOf: "2027-06-01",
      employmentStart: "2026-06-01",
      mainVacationDays: 28,
      periods: [{ start: "2027-01-01", end: "2027-01-14" }],
      calendars,
    });
    expect(warnings).toEqual([]);
  });

  it("Период вне доступных календарей не ломает расчёт", () => {
    const warnings = yearWarnings({
      year: 2026,
      asOf: "2026-06-01",
      employmentStart: "2026-01-01",
      mainVacationDays: 28,
      periods: [{ start: "2025-06-01", end: "2025-06-14" }],
      calendars,
    });
    expect(warnings).toEqual([]);
  });
});
