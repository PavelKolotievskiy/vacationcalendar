import { describe, expect, it } from "vitest";
import { formatDateList, shortDate } from "../lib/date-list";
import { loadProductionCalendar } from "../lib/production-calendar";

describe("компактный список дат", () => {
  it("праздники 2026 идут диапазонами по месяцам", () => {
    expect(formatDateList(loadProductionCalendar(2026).holidays)).toBe(
      "1–8 янв, 23 фев, 8 мар, 1 мая, 9 мая, 12 июн, 4 нояб",
    );
  });

  it("одна дата — без диапазона", () => {
    expect(formatDateList(["2026-02-23"])).toBe("23 фев");
  });

  it("порядок входа не важен, дубли схлопываются", () => {
    expect(formatDateList(["2026-05-09", "2026-05-08", "2026-05-09"])).toBe("8–9 мая");
  });

  it("диапазон через границу месяца не склеивается в один месяц", () => {
    expect(formatDateList(["2026-04-30", "2026-05-01"])).toBe("30 апр – 1 мая");
  });

  it("пустой список даёт пустую строку", () => {
    expect(formatDateList([])).toBe("");
  });

  it("таблица Периодов показывает ДД.ММ", () => {
    expect(shortDate("2026-01-11")).toBe("11.01");
  });
});
