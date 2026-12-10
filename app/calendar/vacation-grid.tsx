"use client";

import { useCallback, useRef, useState } from "react";
import { selectionHint } from "@/lib/selection-hint";
import type { YearGrid } from "@/lib/year-grid";
import { AccountPanel } from "./account-panel";
import { MonthsGrid, YearTabs } from "./calendar-grid";
import { CalendarNotices } from "./calendar-notices";
import { ExportPanel } from "./export-panel";
import { MoneyPanel } from "./money-panel";
import type { CalendarSource, Period, Profile } from "./types";
import { useDragSelection, type PeriodDraft } from "./use-drag-selection";
import { useVacationPeriods } from "./use-vacation-periods";
import { useYearView } from "./use-year-view";
import { YearStatsPanel } from "./year-stats-panel";

export type { CalendarSource } from "./types";

export function VacationGrid({
  grids,
  calendars,
  initialPeriods,
  profile,
}: {
  grids: YearGrid[];
  calendars: CalendarSource[];
  initialPeriods: Period[];
  profile: Profile;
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

  const salaryValue = Number(salary);
  const hint = selection.drag ? selectionHint(grid.months.flatMap((month) => month.days), selection.drag, holidays) : "";

  return (
    <section className="mt-4 select-none">
      <YearTabs
        grids={grids}
        activeYear={grid.year}
        onSelectYear={(next) => {
          setYear(next);
          selection.resetFocus(next);
        }}
      />

      <CalendarNotices error={error} outOfRange={countedPeriods.length < periods.length} warnings={warnings} />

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

      <YearStatsPanel grid={grid} stats={stats} selectionHint={hint} />

      <MoneyPanel
        salary={salary}
        onSalaryChange={setSalary}
        salaryValue={salaryValue}
        stats={stats}
        grid={grid}
        holidays={holidays}
      />

      <ExportPanel grid={grid} periods={periods} stats={stats} salaryValue={salaryValue} />

      <AccountPanel />

      <p className="mt-3 text-sm text-neutral-600">
        Перетащи по дням, чтобы отметить отпуск. Клик по отмеченному удаляет его, тяга за синюю грань меняет границу.
        Красным праздники, жёлтым перенесённые дни отдыха, серым выходные.
      </p>
    </section>
  );
}
