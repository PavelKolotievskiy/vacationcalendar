"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { YearGrid } from "@/lib/year-grid";
import { periodOverlapsYear, periodsWithinYears } from "@/lib/vacation-calc";
import { yearVacationStats } from "@/lib/vacation-stats";
import { vacationWarnings } from "@/lib/vacation-warnings";
import { AccountPanel } from "./account-panel";
import { MonthsGrid, YearTabs } from "./calendar-grid";
import { ExportPanel } from "./export-panel";
import { MoneyPanel } from "./money-panel";
import { YearStatsPanel } from "./year-stats-panel";
import type { CalendarSource, Period, Profile } from "./types";

export type { CalendarSource } from "./types";

type Drag = { start: string; end: string; periodId?: string; edge?: "start" | "end"; moved: boolean };

const shiftDate = (date: string, days: number) => {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
};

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
  const [periods, setPeriods] = useState<Period[]>(initialPeriods);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [error, setError] = useState("");
  const [salary, setSalary] = useState("");
  const [focusedDate, setFocusedDate] = useState(() => (grids[0] ? `${grids[0].year}-01-01` : ""));
  const gridRef = useRef<HTMLDivElement>(null);

  // Состояние и ref меняются вместе: pointer-обработчики читают ref, поэтому
  // не зависят от того, успел ли React перерисовать компонент к моменту события.
  const trackDrag = useCallback((next: Drag | null) => {
    dragRef.current = next;
    setDrag(next);
  }, []);

  useEffect(() => {
    fetch("/api/periods")
      .then((response) => response.json())
      .then((data) => setPeriods(Array.isArray(data) ? data : []));
  }, []);

  const grid = grids.find((candidate) => candidate.year === year) ?? grids[0];

  const lookupCalendar = useCallback(
    (candidateYear: number) => {
      const calendar = calendars.find((candidate) => candidate.year === candidateYear);
      if (!calendar) throw new Error(`Нет данных календаря на ${candidateYear} год`);
      return calendar;
    },
    [calendars],
  );

  const warningsFor = useCallback(
    (nextPeriods: Period[], activeYear: number) => {
      const counted = periodsWithinYears(
        nextPeriods.map((period) => ({ start: period.start, end: period.end })),
        calendars.map((calendar) => calendar.year),
      );
      const inYear = (candidateYear: number) =>
        counted
          .filter((period) => periodOverlapsYear(period, candidateYear))
          .map((period) => ({ start: period.start, end: period.end }));

      return vacationWarnings(
        {
          year: activeYear,
          asOf: profile.asOf,
          profile: { employmentStart: profile.employmentStart, mainVacationDays: profile.mainVacationDays },
          periods: inYear(activeYear),
          previousYearPeriods: inYear(activeYear - 1),
        },
        lookupCalendar,
      );
    },
    [calendars, lookupCalendar, profile],
  );

  const warnings = useMemo(() => warningsFor(periods, year), [warningsFor, periods, year]);

  const commitDrag = useCallback(
    async (activeDrag: Drag) => {
      trackDrag(null);
      if (activeDrag.periodId && !activeDrag.edge && !activeDrag.moved) {
        const response = await fetch(`/api/periods/${activeDrag.periodId}`, { method: "DELETE" });
        if (response.ok) {
          setPeriods((current) => current.filter((period) => period.id !== activeDrag.periodId));
        }
        return;
      }

      const ordered =
        activeDrag.start <= activeDrag.end
          ? { start: activeDrag.start, end: activeDrag.end }
          : { start: activeDrag.end, end: activeDrag.start };
      const response = activeDrag.periodId
        ? await fetch(`/api/periods/${activeDrag.periodId}`, {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(ordered),
          })
        : await fetch("/api/periods", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(ordered),
          });

      const body = (await response.json()) as Period | { error?: string };
      if (!response.ok) {
        setError("error" in body ? body.error ?? "" : "Не удалось сохранить");
        return;
      }

      const saved = body as Period;
      setError("");
      setPeriods((current) =>
        activeDrag.periodId ? current.map((period) => (period.id === activeDrag.periodId ? saved : period)) : [...current, saved],
      );
    },
    [trackDrag],
  );

  // Подписка на window живёт всё время жизни компонента: Период завершается,
  // даже если указатель отпустили вне сетки или за окном.
  useEffect(() => {
    const finish = () => {
      const active = dragRef.current;
      if (active) void commitDrag(active);
    };
    const cancel = () => trackDrag(null);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [commitDrag, trackDrag]);

  if (!grid) return null;

  const salaryValue = Number(salary);
  const salaryError =
    salary !== "" && (!Number.isFinite(salaryValue) || salaryValue <= 0) ? "Оклад должен быть положительным числом" : "";

  const countedPeriods = periodsWithinYears(
    periods.map((period) => ({ start: period.start, end: period.end })),
    calendars.map((calendar) => calendar.year),
  );

  const stats = yearVacationStats({ year: grid.year, periods: countedPeriods }, lookupCalendar);

  const selectionStart = drag ? (drag.start < drag.end ? drag.start : drag.end) : null;
  const selectionEnd = drag ? (drag.start < drag.end ? drag.end : drag.start) : null;

  const selectionHint = (() => {
    if (!drag) return "";
    const first = drag.start < drag.end ? drag.start : drag.end;
    const last = drag.start < drag.end ? drag.end : drag.start;
    const days = grid.months
      .flatMap((month) => month.days)
      .filter((day) => day.date >= first && day.date <= last);
    const holidays = days.filter((day) => lookupCalendar(Number(day.date.slice(0, 4))).holidays.includes(day.date));
    if (holidays.length === 0) return "";
    return `из ${days.length} выделенных дней ${days.length - holidays.length} оплачиваются: ${holidays.join(", ")} праздничные`;
  })();

  const periodAt = (date: string) => periods.find((period) => date >= period.start && date <= period.end);

  function beginDrag(date: string, event: React.PointerEvent<HTMLElement>) {
    if (event.button !== 0 || dragRef.current) return;
    event.preventDefault();
    // Захват указателя держит pointermove и pointerup на ячейке, даже если
    // палец или курсор ушёл за её пределы.
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Браузер без pointer capture: drag всё равно работает, пока указатель над сеткой.
    }

    const period = periodAt(date);
    const resize = (event.target as HTMLElement).dataset.resize;
    if (period && resize) {
      trackDrag({ start: period.start, end: period.end, periodId: period.id, edge: resize as "start" | "end", moved: false });
      return;
    }
    if (period) {
      trackDrag({ start: period.start, end: period.end, periodId: period.id, moved: false });
      return;
    }
    trackDrag({ start: date, end: date, moved: false });
  }

  function extendDrag(date: string) {
    const current = dragRef.current;
    if (!current || (current.periodId && !current.edge)) return;
    const next =
      current.edge === "start" ? { ...current, start: date, moved: true } : { ...current, end: date, moved: true };
    trackDrag(next);
  }

  // На тач-экране нет hover, а pointer capture перенаправляет события на ячейку,
  // где началось выделение, поэтому день под пальцем ищем через elementFromPoint.
  function handlePointerMove(event: React.PointerEvent) {
    if (!dragRef.current) return;
    const element = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
    const date = element?.closest<HTMLElement>("[data-day]")?.dataset.day;
    if (date) extendDrag(date);
  }

  function focusDay(date: string) {
    setFocusedDate(date);
    gridRef.current?.querySelector<HTMLElement>(`[data-day="${date}"]`)?.focus();
  }

  function handleGridKeyDown(event: React.KeyboardEvent) {
    const currentDay = (document.activeElement as HTMLElement | null)?.dataset.day ?? focusedDate;
    if (!grid || !currentDay) return;

    const delta = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[event.key];
    if (delta !== undefined) {
      event.preventDefault();
      const next = shiftDate(currentDay, delta);
      if (next.slice(0, 4) !== String(grid.year)) return;
      focusDay(next);
      extendDrag(next);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const active = dragRef.current;
      if (active) {
        void commitDrag(active);
        return;
      }
      const period = periodAt(currentDay);
      trackDrag(
        period
          ? { start: period.start, end: period.end, periodId: period.id, moved: false }
          : { start: currentDay, end: currentDay, moved: false },
      );
      return;
    }

    if (event.key === "Escape") trackDrag(null);
  }

  return (
    <section className="mt-4 select-none">
      <YearTabs
        grids={grids}
        activeYear={grid.year}
        onSelectYear={(next) => {
          setYear(next);
          setFocusedDate(`${next}-01-01`);
        }}
      />

      {error ? <p className="mt-3 border border-red-300 bg-red-50 p-2 text-red-700">{error}</p> : null}

      {countedPeriods.length < periods.length ? (
        <p className="mt-3 border border-amber-300 bg-amber-50 p-2 text-amber-800">
          Часть Периодов выходит за пределы доступных лет и не участвует в расчётах.
        </p>
      ) : null}

      {warnings.length > 0 ? (
        <ul className="mt-3 space-y-1">
          {warnings.map((warning) => (
            <li key={warning.code + warning.message} className="border border-amber-300 bg-amber-50 p-2 text-amber-800">
              {warning.message}
            </li>
          ))}
        </ul>
      ) : null}

      <div ref={gridRef} onKeyDown={handleGridKeyDown} onPointerMove={handlePointerMove}>
        <MonthsGrid
          grid={grid}
          periods={periods}
          focusedDate={focusedDate}
          selectionStart={selectionStart}
          selectionEnd={selectionEnd}
          onBeginDrag={beginDrag}
          onFocusDay={setFocusedDate}
        />
      </div>

      <YearStatsPanel grid={grid} stats={stats} selectionHint={selectionHint} />

      <MoneyPanel
        salary={salary}
        onSalaryChange={setSalary}
        salaryValue={salaryValue}
        salaryError={salaryError}
        stats={stats}
        grid={grid}
        holidays={lookupCalendar(grid.year).holidays}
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
