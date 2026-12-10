import { exportYearParam } from "./export";
import { loadProductionCalendar, MissingProductionCalendarError } from "./production-calendar";
import { buildYearGrid, type YearGrid } from "./year-grid";

export type ExportGridResolution =
  | { ok: true; year: number; grid: YearGrid }
  | { ok: false; status: number; error: string };

/** Год и годовая сетка для экспорта: `?year=`, по умолчанию текущий год. */
export function resolveExportGrid(request: Request): ExportGridResolution {
  const year = exportYearParam(new URL(request.url).searchParams.get("year"), new Date().getUTCFullYear());
  if (year === null) {
    return { ok: false, status: 400, error: "Год должен быть целым числом от 2000 до 2100" };
  }
  try {
    return { ok: true, year, grid: buildYearGrid(loadProductionCalendar(year)) };
  } catch (error) {
    if (error instanceof MissingProductionCalendarError) {
      return { ok: false, status: 404, error: `Нет данных календаря на ${year} год` };
    }
    throw error;
  }
}
