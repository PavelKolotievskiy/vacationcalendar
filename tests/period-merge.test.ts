import { describe, expect, it } from "vitest";
import { areAdjacent, mergeAdjacentPeriods, type StoredPeriod } from "../lib/period-merge";

const day = (value: string) => new Date(`${value}T00:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);
const period = (id: string, start: string, end: string): StoredPeriod => ({
  id,
  startDate: day(start),
  endDate: day(end),
});

describe("склейка смежных Периодов", () => {
  it("два выделения подряд дают один Период", () => {
    const result = mergeAdjacentPeriods([period("a", "2026-07-01", "2026-07-05")], {
      start: day("2026-07-06"),
      end: day("2026-07-10"),
    });
    expect([iso(result.start), iso(result.end)]).toEqual(["2026-07-01", "2026-07-10"]);
    expect(result.absorbedIds).toEqual(["a"]);
  });

  it("склеивает с двух сторон и по цепочке", () => {
    const result = mergeAdjacentPeriods(
      [period("a", "2026-07-01", "2026-07-05"), period("c", "2026-07-11", "2026-07-15")],
      { start: day("2026-07-06"), end: day("2026-07-10") },
    );
    expect([iso(result.start), iso(result.end)]).toEqual(["2026-07-01", "2026-07-15"]);
    expect(result.absorbedIds.sort()).toEqual(["a", "c"]);
  });

  it("склейка через границу года", () => {
    const result = mergeAdjacentPeriods([period("a", "2026-12-29", "2026-12-31")], {
      start: day("2027-01-01"),
      end: day("2027-01-02"),
    });
    expect([iso(result.start), iso(result.end)]).toEqual(["2026-12-29", "2027-01-02"]);
  });

  it("однодневные Периоды склеиваются", () => {
    const result = mergeAdjacentPeriods([period("a", "2026-07-05", "2026-07-05")], {
      start: day("2026-07-06"),
      end: day("2026-07-06"),
    });
    expect([iso(result.start), iso(result.end)]).toEqual(["2026-07-05", "2026-07-06"]);
  });

  it("разрыв в один день не склеивается", () => {
    const result = mergeAdjacentPeriods([period("a", "2026-07-01", "2026-07-05")], {
      start: day("2026-07-07"),
      end: day("2026-07-10"),
    });
    expect(result.absorbedIds).toEqual([]);
    expect([iso(result.start), iso(result.end)]).toEqual(["2026-07-07", "2026-07-10"]);
  });

  it("смежность — это ровно следующий календарный день", () => {
    expect(areAdjacent(day("2026-07-05"), day("2026-07-06"))).toBe(true);
    expect(areAdjacent(day("2026-07-05"), day("2026-07-07"))).toBe(false);
    expect(areAdjacent(day("2026-12-31"), day("2027-01-01"))).toBe(true);
  });
});
