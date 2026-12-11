import { loadProductionCalendar } from "./production-calendar";
import { buildYearGrid, type YearGrid } from "./year-grid";

/**
 * Сетка года из данных календаря: годится как `CalendarLike` для подсчёта дней Периода.
 * Живёт отдельно от `year-grid`, чтобы клиентские компоненты не тянули `node:fs` через
 * загрузчик JSON.
 */
export function loadYearGrid(year: number): YearGrid {
  return buildYearGrid(loadProductionCalendar(year));
}
