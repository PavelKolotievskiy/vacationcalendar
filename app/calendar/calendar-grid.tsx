"use client";

import { mondayFirstOffset, WEEKDAYS, type DayKind, type GridDay, type YearGrid } from "@/lib/year-grid";
import { monthName } from "@/lib/month-names";
import type { Period } from "./types";

const kindClass: Record<DayKind, string> = {
  working: "border-cal-border bg-cal-cell text-ink",
  weekend: "border-cal-border bg-weekend text-weekend-ink",
  holiday: "border-cal-border bg-holiday text-holiday-ink",
  transferredDayOff: "border-cal-border bg-holiday text-holiday-ink",
};

const shortenedClass = "border-cal-border bg-shortened text-shortened-ink";

// Штриховка = отпуск: каждая ячейка обведена тёмно-синим, как на макете.
const periodClass =
  "border-2 border-vacation-line bg-[repeating-linear-gradient(45deg,#d3e4f6_0,#d3e4f6_4px,#98b8e9_4px,#98b8e9_8px)] font-semibold text-vacation-ink";

const selectedClass = "border-cal-border bg-[#dbe8fb] text-ink";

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
          className={`rounded-md border px-3 py-1 text-sm font-medium transition-colors ${
            candidate.year === activeYear
              ? "border-white bg-white text-navy-band"
              : "border-white/40 text-white hover:border-white/70 hover:bg-white/10"
          }`}
          onClick={() => onSelectYear(candidate.year)}
        >
          {candidate.year}
        </button>
      ))}
    </div>
  );
}

/** Шесть недель по семь ячеек: месяцы в ряду получаются одной высоты, как на макете. */
function monthWeeks(month: { days: GridDay[] }) {
  const offset = mondayFirstOffset(month.days[0].date);
  const slots = new Map<number, GridDay>();
  month.days.forEach((day, index) => slots.set(offset + index, day));
  return Array.from({ length: 6 }, (_, row) =>
    Array.from({ length: 7 }, (_, column) => ({ column, day: slots.get(row * 7 + column) })),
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
    <div className="grid grid-cols-1 items-start gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {grid.months.map((month) => (
        <div key={month.month} data-month-block={month.month} className="border-t border-cal-border pt-2.5">
          <h3 className="flex items-baseline justify-between gap-2">
            <span className="text-lg font-bold text-ink-strong">{monthName(month.month)}</span>
            <span className="text-right text-xs text-muted">
              {`${month.workingDays} раб. / ${month.days.length - month.workingDays} вых.`}
            </span>
          </h3>
          <table
            role="grid"
            aria-label={`${monthName(month.month)} ${grid.year} года`}
            className="mt-1.5 w-full table-fixed border-collapse text-center"
          >
            <thead>
              <tr>
                {WEEKDAYS.map((weekday, index) => (
                  <th
                    key={`${month.month}-weekday-${weekday}`}
                    scope="col"
                    className={`h-6 border border-cal-border text-xs font-medium leading-none ${
                      index >= 5 ? "bg-head-weekend text-ink" : "bg-head text-ink"
                    }`}
                  >
                    {weekday}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {monthWeeks(month).map((week, row) => (
                <tr key={`${month.month}-week-${row}`}>
                  {week.map(({ column, day }) => {
                    if (!day) {
                      return (
                        <td
                          key={`${month.month}-empty-${row}-${column}`}
                          aria-hidden="true"
                          className={`h-[34px] border border-cal-border ${column >= 5 ? "bg-weekend" : "bg-cal-cell"}`}
                        />
                      );
                    }

                    const period = periodAt(day.date);
                    const selected =
                      selectionStart !== null &&
                      selectionEnd !== null &&
                      day.date >= selectionStart &&
                      day.date <= selectionEnd;
                    const look = period
                      ? periodClass
                      : selected
                        ? selectedClass
                        : day.shortened
                          ? shortenedClass
                          : kindClass[day.kind];
                    return (
                      <td
                        key={day.date}
                        data-day={day.date}
                        data-kind={day.kind}
                        data-shortened={day.shortened ? "true" : undefined}
                        data-period={period?.id}
                        data-selected={selected ? "true" : undefined}
                        data-column={column + 1}
                        role="gridcell"
                        tabIndex={focusedDate === day.date ? 0 : -1}
                        aria-selected={Boolean(period) || selected}
                        aria-label={`${monthName(month.month)}, ${day.dayOfMonth}${kindLabel[day.kind]}${
                          day.shortened ? ", сокращённый на час" : ""
                        }`}
                        onPointerDown={(event) => onBeginDrag(day.date, event)}
                        onFocus={() => onFocusDay(day.date)}
                        className={`relative h-[34px] cursor-pointer touch-none border p-0 align-middle text-[15px] leading-none focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-vacation-ink ${look}`}
                      >
                        {period && day.date === period.start ? (
                          <span
                            data-resize="start"
                            className="absolute inset-y-0 left-0 z-10 w-1.5 cursor-col-resize"
                          />
                        ) : null}
                        {period && day.date === period.end ? (
                          <span
                            data-resize="end"
                            className="absolute inset-y-0 right-0 z-10 w-1.5 cursor-col-resize"
                          />
                        ) : null}
                        {day.dayOfMonth}
                        {day.shortened ? <span aria-hidden="true">*</span> : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
