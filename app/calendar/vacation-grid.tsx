"use client";

import { useCallback, useRef, useState } from "react";
import { selectionHint } from "@/lib/selection-hint";
import type { YearGrid } from "@/lib/year-grid";
import { AccountPanel } from "./account-panel";
import { MonthsGrid, YearTabs } from "./calendar-grid";
import { CalendarNotices } from "./calendar-notices";
import { ExportPanel } from "./export-panel";
import { LegendPanel } from "./legend-panel";
import { LogoutButton } from "./logout-button";
import { MoneyPanel } from "./money-panel";
import { MonthsSummary } from "./months-summary";
import { ProfileForm } from "./profile-form";
import type { CalendarSource, Period, Profile } from "./types";
import { useDragSelection, type PeriodDraft } from "./use-drag-selection";
import { useVacationPeriods } from "./use-vacation-periods";
import { useYearView } from "./use-year-view";
import { VacationDatesPanel } from "./vacation-dates-panel";

export type { CalendarSource } from "./types";

const daysInYear = (year: number) => (new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1 ? 366 : 365);

const formatHours = (hours: number) => `${hours.toLocaleString("ru-RU").replace(/[\u00a0\u202f]/g, " ")} ч`;

/** Строка про постановление: всё из данных, год не захардкожен. */
function decreeLine(year: number, source: CalendarSource | undefined): string {
  if (!source) return "";
  const daysOff = daysInYear(year) - source.totalWorkingDays;
  return `${source.transferDecree} · ${source.totalWorkingDays} рабочих / ${daysOff} выходных и праздничных дней · ${formatHours(source.totalHours.week40)} при 40-часовой неделе`;
}

export function VacationGrid({
  grids,
  calendars,
  initialPeriods,
  profile,
  accrued,
}: {
  grids: YearGrid[];
  calendars: CalendarSource[];
  initialPeriods: Period[];
  profile: Profile;
  accrued: { accruedDays: number; mainVacationDays: number };
}) {
  const [year, setYear] = useState(grids[0]?.year ?? 0);
  const [salary, setSalary] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);
  const { periods, error, save, remove } = useVacationPeriods(initialPeriods);
  const { warnings, countedPeriods, stats, holidays } = useYearView({ year, periods, calendars, profile });

  const commitDraft = useCallback(
    (draft: PeriodDraft) =>
      draft.periodId && !draft.edge && !draft.moved
        ? remove(draft.periodId)
        : save({ start: draft.start, end: draft.end, periodId: draft.periodId }),
    [remove, save],
  );
  const selection = useDragSelection({ year, periods, gridRef, onCommit: commitDraft });

  const grid = grids.find((candidate) => candidate.year === year) ?? grids[0];
  if (!grid) return null;

  const source = calendars.find((candidate) => candidate.year === grid.year);
  const salaryValue = Number(salary);
  const hint = selection.drag ? selectionHint(grid.months.flatMap((month) => month.days), selection.drag, holidays) : "";

  return (
    <section className="select-none">
      <header className="-mx-6 rounded-xl bg-navy-band px-6 py-4 text-white shadow-sm sm:-mx-8 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-white">{`Календарь отпусков — ${grid.year}`}</h1>
            <p className="mt-1.5 text-sm text-[#c9d6ea]">
              Накопленные дни: {accrued.accruedDays} из {accrued.mainVacationDays}
            </p>
            {source ? <p className="mt-1 text-xs text-[#aebfd8]">{decreeLine(grid.year, source)}</p> : null}
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="hidden text-base font-bold tracking-wide text-gold xl:block">Даты отпуска</span>
            <LogoutButton />
          </div>
        </div>
        <div className="mt-4">
          <YearTabs
            grids={grids}
            activeYear={grid.year}
            onSelectYear={(next) => {
              setYear(next);
              selection.resetFocus(next);
            }}
          />
        </div>
      </header>

      <CalendarNotices error={error} outOfRange={countedPeriods.length < periods.length} warnings={warnings} />

      <div className="mt-5 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_384px]">
        <div>
          <div ref={gridRef} onKeyDown={selection.handleKeyDown} onPointerMove={selection.handlePointerMove}>
            <MonthsGrid
              grid={grid}
              periods={periods}
              focusedDate={selection.focusedDate}
              selectionStart={selection.selectionStart}
              selectionEnd={selection.selectionEnd}
              onBeginDrag={selection.beginDrag}
              onFocusDay={selection.setFocusedDate}
            />
          </div>
          {hint ? <p className="mt-2 text-sm text-blue-700">{hint}</p> : null}
          <p className="mt-4 border-t border-cal-border pt-2.5 text-xs leading-5 text-muted">
            {`* — предпраздничные дни, сокращённые на час. Источник: ${
              source ? `${source.transferDecree}, ` : ""
            }ст. 112 ТК РФ.`}
          </p>
        </div>

        <aside className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-1">
          <VacationDatesPanel grid={grid} stats={stats} salaryValue={salaryValue} holidays={holidays} />
          <LegendPanel
            holidays={source?.holidays ?? []}
            additionalDaysOff={source?.additionalDaysOff ?? []}
            preholidayShortened={source?.preholidayShortened ?? []}
          />
          <MonthsSummary grid={grid} />
        </aside>
      </div>

      <MoneyPanel
        salary={salary}
        onSalaryChange={setSalary}
        salaryValue={salaryValue}
        stats={stats}
        grid={grid}
        holidays={holidays}
      />

      <ProfileForm />

      <ExportPanel grid={grid} periods={periods} stats={stats} salaryValue={salaryValue} />

      <AccountPanel />

      <p className="mt-3 text-sm text-muted">
        Перетащи по дням, чтобы отметить отпуск. Клик по отмеченному удаляет его, тяга за синюю грань меняет границу.
      </p>
    </section>
  );
}
