"use client";

import { useEffect, useState } from "react";
import type { YearGrid } from "@/lib/year-grid";
import { yearVacationStats } from "@/lib/vacation-stats";

type Period = { id: string; start: string; end: string };


type Drag = { start: string; end: string; periodId?: string; edge?: "start" | "end"; moved: boolean };

const kindClass: Record<string, string> = {
  working: "border-neutral-300 bg-white",
  weekend: "border-neutral-200 bg-neutral-100 text-neutral-400",
  holiday: "border-red-300 bg-red-50 text-red-700 font-semibold",
  transferredDayOff: "border-amber-300 bg-amber-50 text-amber-700",
};

export function VacationGrid({ grids }: { grids: YearGrid[] }) {
  const [year, setYear] = useState(grids[0]?.year ?? 0);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [error, setError] = useState("");

  const grid = grids.find((candidate) => candidate.year === year) ?? grids[0];

  useEffect(() => {
    fetch("/api/periods")
      .then((response) => response.json())
      .then((data) => setPeriods(Array.isArray(data) ? data : []));
  }, []);

  async function commit(drag: Drag) {
    const ordered = drag.start <= drag.end ? { start: drag.start, end: drag.end } : { start: drag.end, end: drag.start };
    const response = drag.periodId
      ? await fetch(`/api/periods/${drag.periodId}`, {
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
    setError("");
    setPeriods((current) => (drag.periodId ? current.map((p) => (p.id === drag.periodId ? body : p)) : [...current, body]));
  }

  async function remove(periodId: string) {
    const response = await fetch(`/api/periods/${periodId}`, { method: "DELETE" });
    if (response.ok) setPeriods((current) => current.filter((period) => period.id !== periodId));
  }

  async function commit(drag: Drag) {
    const ordered = drag.start <= drag.end ? { start: drag.start, end: drag.end } : { start: drag.end, end: drag.start };
    const response = drag.periodId
      ? await fetch(`/api/periods/${drag.periodId}`, {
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
    setError("");
    setPeriods((current) => (drag.periodId ? current.map((p) => (p.id === drag.periodId ? body : p)) : [...current, body]));
  }

  async function remove(periodId: string) {
    const response = await fetch(`/api/periods/${periodId}`, { method: "DELETE" });
    if (response.ok) setPeriods((current) => current.filter((period) => period.id !== periodId));
  }

  function periodAt(date: string) {
    return periods.find((period) => date >= period.start && date <= period.end);
  }

  function beginDrag(date: string, event: React.MouseEvent) {
    event.preventDefault();
    const period = periodAt(date);
    if (period && (event.target as HTMLElement).dataset.resize === "start") {
      setDrag({ start: period.start, end: period.end, periodId: period.id, edge: "start", moved: false });
      return;
    }
    if (period && (event.target as HTMLElement).dataset.resize === "end") {
      setDrag({ start: period.start, end: period.end, periodId: period.id, edge: "end", moved: false });
      return;
    }
    if (period) {
      setDrag({ start: period.start, end: period.end, periodId: period.id, moved: false });
      return;
    }
    setDrag({ start: date, end: date, moved: false });
  }

  function extendDrag(date: string) {
    setDrag((current) => {
      if (!current) return current;
      if (current.periodId && !current.edge) return current;
      if (current.edge === "start") return { ...current, start: date, moved: true };
      return { ...current, end: date, moved: true };
    });
  }

  function release() {
    setDrag((current) => {
      if (!current) return current;
      if (current.periodId && !current.edge && !current.moved) {
        void remove(current.periodId);
        return null;
      }
      return current;
    });
  }

  useEffect(() => {
    if (!drag) return;
    function finish() {
      void commit(drag);
      setDrag(null);
    }
    window.addEventListener("mouseup", finish);
    return () => window.removeEventListener("mouseup", finish);
  }, [drag]);

  if (!grid) return null;

  const stats = yearVacationStats(
    { year: grid.year, periods: periods.map((period) => ({ start: period.start, end: period.end })) },
    (year) => {
      const candidate = grids.find((item) => item.year === year);
      if (!candidate) throw new Error(`Нет данных календаря на ${year} год`);
      return {
        ...candidate,
        holidays: candidate.months.flatMap((month) => month.days.filter((day) => day.kind === "holiday").map((day) => day.date)),
        additionalDaysOff: candidate.months.flatMap((month) =>
          month.days.filter((day) => day.kind === "transferredDayOff").map((day) => day.date),
        ),
      };
    },
  );

  const selectionHint = (() => {
    if (!drag) return "";
    const first = drag.start < drag.end ? drag.start : drag.end;
    const last = drag.start < drag.end ? drag.end : drag.start;
    const days = grid.months
      .flatMap((month) => month.days)
      .filter((day) => day.date >= first && day.date <= last);
    const holidays = days.filter((day) => day.kind === "holiday").map((day) => day.date);
    if (holidays.length === 0) return "";
    return `из ${days.length} выделенных дней ${days.length - holidays.length} оплачиваются: ${holidays.join(", ")} праздничные`;
  })();

  return (
    <section className="mt-4 select-none">
      <div className="flex gap-2">
        {grids.map((candidate) => (
          <button
            key={candidate.year}
            type="button"
            className={`border px-3 py-1 ${candidate.year === grid.year ? "bg-neutral-900 text-white" : ""}`}
            onClick={() => setYear(candidate.year)}
          >
            {candidate.year}
          </button>
        ))}
      </div>

      {error ? <p className="mt-3 border border-red-300 bg-red-50 p-2 text-red-700">{error}</p> : null}

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        {grid.months.map((month) => (
          <div key={month.month}>
            <h3 className="font-medium">
              {month.month} <span className="text-neutral-500">рабочих дней: {month.workingDays}</span>
            </h3>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {month.days.map((day) => {
                const period = periodAt(day.date);
                const selected = drag && day.date >= Math.min(drag.start, drag.end) && day.date <= Math.max(drag.start, drag.end);
                const isEdge = period && (day.date === period.start || day.date === period.end);
                return (
                  <span
                    key={day.date}
                    data-day={day.date}
                    data-kind={day.kind}
                    data-period={period?.id}
                    onMouseDown={(event) => beginDrag(day.date, event)}
                    onMouseEnter={() => extendDrag(day.date)}
                    onMouseUp={release}
                    className={`relative border p-1 text-right text-sm ${period ? "border-blue-500 bg-blue-100" : selected ? "border-blue-300 bg-blue-50" : kindClass[day.kind]}`}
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
        ))}
      </div>

      <section className="mt-4 border p-3">
        <h2 className="font-medium">Статистика {grid.year} года</h2>
        <p className="mt-1">
          Выделено {stats.selectedDays} дней, оплачивается {stats.paidDays}
        </p>
        {stats.periods.length > 0 ? (
          <ul className="mt-2 space-y-1 text-sm">
            {stats.periods.map((period) => (
              <li key={`${period.start}-${period.end}`}>
                {period.start} — {period.end}: выделено {period.selectedDays}, оплачивается {period.paidDays}
                {period.holidaysInside > 0 ? `, праздничных дней внутри ${period.holidaysInside}` : ""}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-neutral-600">Периодов отпуска пока нет.</p>
        )}
        {selectionHint ? <p className="mt-2 text-sm text-blue-700">{selectionHint}</p> : null}
      </section>

      <p className="mt-3 text-sm text-neutral-600">
        Перетащи по дням, чтобы отметить отпуск. Клик по отмеченному удаляет его, тяга за синюю грань меняет границу.
        Красным праздники, жёлтым перенесённые дни отдыха, серым выходные.
      </p>
    </section>
  );
}
