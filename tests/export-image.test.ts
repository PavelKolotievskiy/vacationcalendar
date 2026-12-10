import { describe, expect, it } from "vitest";
import { jpegCanvasSize, monthPlacement, weekdaySlot } from "../lib/export-image";

describe("раскладка JPEG-экспорта", () => {
  it("холст вмещает все 12 месяцев, а не половину", () => {
    const size = jpegCanvasSize(12);
    expect(size.rows).toBe(4);
    for (let index = 0; index < 12; index += 1) {
      const box = monthPlacement(index);
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.left + box.width).toBeLessThanOrEqual(size.width);
      expect(box.top + box.height).toBeLessThanOrEqual(size.height);
    }
  });

  it("ставит день в колонку его дня недели", () => {
    expect(weekdaySlot("2026-01-01", 0).column).toBe(3); // 1 января — четверг
    expect(weekdaySlot("2026-01-01", 13).column).toBe(2); // 14 января — среда
    expect(weekdaySlot("2026-11-01", 0).column).toBe(6); // 1 ноября — воскресенье
    expect(weekdaySlot("2026-03-02", 0).column).toBe(0); // 2 марта — понедельник
  });
});
