import { mondayFirstOffset } from "./year-grid";

// Геометрия JPEG-экспорта вынесена из компонента: раскладка месяцев и дней
// считается здесь, а canvas только рисует по готовым координатам.
export type JpegLayout = {
  cell: number;
  gap: number;
  labelHeight: number;
  headerHeight: number;
  columns: number;
};

export const DEFAULT_JPEG_LAYOUT: JpegLayout = {
  cell: 28,
  gap: 4,
  labelHeight: 22,
  headerHeight: 18,
  columns: 3,
};

export type CanvasSize = { width: number; height: number; rows: number };

export type MonthPlacement = { left: number; top: number; width: number; height: number };

export type WeekdaySlot = { column: number; row: number };

const monthWidth = (layout: JpegLayout) => 7 * (layout.cell + layout.gap) + layout.gap;

const monthHeight = (layout: JpegLayout) =>
  6 * (layout.cell + layout.gap) + layout.labelHeight + layout.headerHeight + layout.gap;

export function jpegCanvasSize(monthCount: number, layout: JpegLayout = DEFAULT_JPEG_LAYOUT): CanvasSize {
  const rows = Math.ceil(monthCount / layout.columns);
  return {
    rows,
    width: monthWidth(layout) * layout.columns + layout.gap * (layout.columns + 1),
    height: monthHeight(layout) * rows + layout.gap * (rows + 1),
  };
}

export function monthPlacement(index: number, layout: JpegLayout = DEFAULT_JPEG_LAYOUT): MonthPlacement {
  const column = index % layout.columns;
  const row = Math.floor(index / layout.columns);
  return {
    left: layout.gap + column * (monthWidth(layout) + layout.gap),
    top: layout.gap + row * (monthHeight(layout) + layout.gap),
    width: monthWidth(layout),
    height: monthHeight(layout),
  };
}

/** Колонка и ряд дня внутри месяца, если неделя начинается с понедельника. */
export function weekdaySlot(firstDate: string, dayIndex: number): WeekdaySlot {
  const slot = mondayFirstOffset(firstDate) + dayIndex;
  return { column: slot % 7, row: Math.floor(slot / 7) };
}
