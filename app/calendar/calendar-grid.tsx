"use client";

import { mondayFirstOffset, WEEKDAYS, type YearGrid } from "@/lib/year-grid";
import { weekdaySlot } from "@/lib/export-image";
import { monthName } from "@/lib/month-names";
import type { Period } from "./types";

const kindClass: Record<string, string> = {
  working: "border-neutral-300 bg-white",
  weekend: "border-neutral-200 bg-neutral-100 text-neutral-400",
  holiday: "border-red-300 bg-red-50 text-red-700 font-semibold",
  transferredDayOff: "border-amber-300 bg-amber-50 text-amber-700",
};

const kindLabel: Record<string, string> = {
  holiday: ", праздничный день",
  weekend: ", выходной",
  transferredDayOff: ", перенесённый выходной",
};

export function YearTabs({
  grids,
  activeYear,
  onSelectYear,
}: {
  grids: YearGrid[];
  activeYear: number;
  onSelectYear: (year: number) => void;
}) {
  return (
    <div className="flex gap-2">
      {grids.map((candidate) => (
        <button
          key={candidate.year}
          type="button"
          className={`border px-3 py-1 ${candidate.year === activeYear ? "bg-neutral-900 text-white" : ""}`}
          onClick={() => onSelectYear(candidate.year)}
        >
          {candidate.year}
        </button>
      ))}
    </div>
  );
}

export function MonthsGrid({
  grid,
  periods,
  focusedDate,
  selectionStart,
  selectionEnd,
  onBeginDrag,
  onFocusDay,
}: {
  grid: YearGrid;
  periods: Period[];
  focusedDate: string;
  selectionStart: string | null;
  selectionEnd: string | null;
  onBeginDrag: (date: string, event: React.PointerEvent<HTMLElement>) => void;
  onFocusDay: (date: string) => void;
}) {
  const periodAt = (date: string) => periods.find((period) => date >= period.start && date <= period.end);

  return (
    <div className="mt-4 grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3" role="grid" aria-label={`Календарь ${grid.year} года`}>
      {grid.months.map((month) => {
        const offset = mondayFirstOffset(month.days[0].date);
        return (
          <div key={month.month} data-month-block={month.month}>
            <h3 className="font-medium">
              {monthName(month.month)}{" "}
              <span className="text-neutral-500">рабочих дней: {month.workingDays}</span>
            </h3>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {WEEKDAYS.map((weekday, index) => (
                <span
                  key={`${month.month}-weekday-${weekday}`}
                  className={`p-1 text-center text-xs ${index >= 5 ? "text-neutral-400" : "text-neutral-500"}`}
                >
                  {weekday}
                </span>
              ))}
              {Array.from({ length: offset }, (_, index) => (
                <span key={`${month.month}-offset-${index}`} aria-hidden="true" className="p-1" />
              ))}
              {month.days.map((day, dayIndex) => {
                const period = periodAt(day.date);
                const selected =
                  selectionStart !== null &&
                  selectionEnd !== null &&
                  day.date >= selectionStart &&
                  day.date <= selectionEnd;
                const isEdge = period && (day.date === period.start || day.date === period.end);
                return (
                  <span
                    key={day.date}
                    data-day={day.date}
                    data-kind={day.kind}
                    data-period={period?.id}
                    data-selected={selected ? "true" : undefined}
                    data-column={weekdaySlot(month.days[0].date, dayIndex).column + 1}
                    role="gridcell"
                    tabIndex={focusedDate === day.date ? 0 : -1}
                    aria-selected={Boolean(period) || selected}
                    aria-label={`${monthName(month.month)}, ${day.dayOfMonth}${kindLabel[day.kind] ?? ""}`}
                    onPointerDown={(event) => onBeginDrag(day.date, event)}
                    onFocus={() => onFocusDay(day.date)}
                    className={`relative touch-none border p-1 text-right text-sm ${period ? "border-blue-500 bg-blue-100" : selected ? "border-blue-300 bg-blue-50" : kindClass[day.kind]}`}
                  >
                    {isEdge ? (
                      <span
                        data-resize={day.date === period.start ? "start" : "end"}
                        className="absolute left-0 top-0 h-full w-1 cursor-col-resize"
                      />
                    ) : null}
                    {day.dayOfMonth}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
