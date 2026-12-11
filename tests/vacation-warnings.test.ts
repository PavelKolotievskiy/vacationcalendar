import { describe, expect, it } from "vitest";
import { loadProductionCalendar } from "../lib/production-calendar";
import { vacationWarnings, yearWarnings } from "../lib/vacation-warnings";

const profile = { mainVacationDays: 28 };
const calendars = [loadProductionCalendar(2026), loadProductionCalendar(2027)];

describe("предупреждения правил ТК РФ", () => {
  it("перебор дней года предупреждает, но не блокирует", () => {
    const warnings = vacationWarnings(
      {
        year: 2026,
        asOf: "2026-09-14",
        profile,
        periods: [
          { start: "2026-01-01", end: "2026-01-14" },
          { start: "2026-07-01", end: "2026-07-31" },
        ],
      },
      loadProductionCalendar,
    );
    expect(warnings.map((w) => w.code)).toContain("over-plan");
  });

  it("разделение отпуска без части от 14 дней предупреждает", () => {
    const warnings = vacationWarnings(
      {
        year: 2026,
        asOf: "2026-09-14",
        profile,
        periods: [
          { start: "2026-07-01", end: "2026-07-10" },
          { start: "2026-08-01", end: "2026-08-13" },
        ],
      },
      loadProductionCalendar,
    );
    expect(warnings.map((w) => w.code)).toContain("no-part-of-14-days");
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
      { year: 2026, asOf: "2026-09-14", profile, periods: [{ start: "2026-07-01", end: "2026-07-28" }] },
      loadProductionCalendar,
    );
    expect(warnings).toEqual([]);
  });

  it("ранний отпуск и пустой прошлый год не оцениваются", () => {
    // employmentStart и Периоды прошлого года больше не входят в расчёт: правило убрано целиком.
    const warnings = vacationWarnings(
      { year: 2026, asOf: "2026-03-01", profile, periods: [{ start: "2026-01-05", end: "2026-01-18" }] },
      loadProductionCalendar,
    );
    const codes: string[] = warnings.map((warning) => warning.code);
    expect(codes).not.toContain("first-vacation-before-six-months");
    expect(codes).not.toContain("two-years-without-vacation");
  });
});

describe("предупреждения по году", () => {
  it("Период через границу года не даёт предупреждений", () => {
    const warnings = yearWarnings({
      year: 2027,
      asOf: "2027-06-01",
      mainVacationDays: 28,
      periods: [{ start: "2026-12-28", end: "2027-01-05" }],
      calendars,
    });
    expect(warnings).toEqual([]);
  });

  it("Период, начавшийся в прошлом году, виден и в текущем", () => {
    const warnings = yearWarnings({
      year: 2027,
      asOf: "2027-06-01",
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
      mainVacationDays: 28,
      periods: [{ start: "2025-06-01", end: "2025-06-14" }],
      calendars,
    });
    expect(warnings).toEqual([]);
  });
});
