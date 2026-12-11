"use client";

import { mondayFirstOffset, WEEKDAYS, type DayKind, type YearGrid } from "@/lib/year-grid";
import { weekdaySlot } from "@/lib/export-image";
import { monthName } from "@/lib/month-names";
import type { Period } from "./types";

const kindClass: Record<DayKind, string> = {
  working: "border-neutral-300 bg-white text-neutral-900",
  weekend: "border-neutral-200 bg-[#dfe6f0] text-neutral-500",
  holiday: "border-[#e0a3af] bg-[#f8d5db] font-semibold text-neutral-900",
  transferredDayOff: "border-[#e0a3af] bg-[#f8d5db] text-neutral-900",
};

const shortenedClass = "border-[#e0c98a] bg-[#fdf0c8] text-neutral-900";

const periodClass =
  "border-blue-700 bg-[repeating-linear-gradient(45deg,#bfdbfe_0,#bfdbfe_4px,#93c5fd_4px,#93c5fd_8px)] text-neutral-900";

const selectedClass = "border-blue-400 bg-blue-100 text-neutral-900";

const kindLabel: Record<DayKind, string> = {
  working: "",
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
            <h3 className="flex items-baseline justify-between font-medium">
              <span>{monthName(month.month)}</span>
              <span className="text-xs text-neutral-500">
                {`${month.workingDays} раб. / ${month.days.length - month.workingDays} вых.`}
              </span>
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
                const look = period
                  ? periodClass
                  : selected
                    ? selectedClass
                    : day.shortened
                      ? shortenedClass
                      : kindClass[day.kind];
                return (
                  <span
                    key={day.date}
                    data-day={day.date}
                    data-kind={day.kind}
                    data-shortened={day.shortened ? "true" : undefined}
                    data-period={period?.id}
                    data-selected={selected ? "true" : undefined}
                    data-column={weekdaySlot(month.days[0].date, dayIndex).column + 1}
                    role="gridcell"
                    tabIndex={focusedDate === day.date ? 0 : -1}
                    aria-selected={Boolean(period) || selected}
                    aria-label={`${monthName(month.month)}, ${day.dayOfMonth}${kindLabel[day.kind]}${
                      day.shortened ? ", сокращённый на час" : ""
                    }`}
                    onPointerDown={(event) => onBeginDrag(day.date, event)}
                    onFocus={() => onFocusDay(day.date)}
                    className={`relative touch-none border p-1 text-right text-sm ${look}`}
                  >
                    {isEdge ? (
                      <span
                        data-resize={day.date === period.start ? "start" : "end"}
                        className="absolute left-0 top-0 h-full w-1 cursor-col-resize"
                      />
                    ) : null}
                    {day.dayOfMonth}
                    {day.shortened ? <span aria-hidden="true">*</span> : null}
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
