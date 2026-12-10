"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Period } from "./types";

export type PeriodDraft = {
  start: string;
  end: string;
  periodId?: string;
  edge?: "start" | "end";
  moved: boolean;
};

const shiftDate = (date: string, days: number) => {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
};

/**
 * Машина выделения Периода: мышь, палец и клавиатура двигают черновик,
 * а завершение (pointerup или Enter) отдаётся в onCommit.
 */
export function useDragSelection({
  year,
  periods,
  gridRef,
  onCommit,
}: {
  year: number;
  periods: Period[];
  gridRef: React.RefObject<HTMLDivElement | null>;
  onCommit: (draft: PeriodDraft) => void | Promise<void>;
}) {
  const [drag, setDrag] = useState<PeriodDraft | null>(null);
  const dragRef = useRef<PeriodDraft | null>(null);
  const [focusedDate, setFocusedDate] = useState(`${year}-01-01`);

  // Состояние и ref меняются вместе: pointer-обработчики читают ref, поэтому
  // не зависят от того, успел ли React перерисовать компонент к моменту события.
  const track = useCallback((next: PeriodDraft | null) => {
    dragRef.current = next;
    setDrag(next);
  }, []);

  // Подписка на window живёт всё время жизни компонента: Период завершается,
  // даже если указатель отпустили вне сетки или за окном.
  useEffect(() => {
    const finish = () => {
      const active = dragRef.current;
      if (!active) return;
      track(null);
      void onCommit(active);
    };
    const cancel = () => track(null);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [onCommit, track]);

  const resetFocus = useCallback((nextYear: number) => setFocusedDate(`${nextYear}-01-01`), []);

  const periodAt = (date: string) => periods.find((period) => date >= period.start && date <= period.end);

  function focusDay(date: string) {
    setFocusedDate(date);
    gridRef.current?.querySelector<HTMLElement>(`[data-day="${date}"]`)?.focus();
  }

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
      track({ start: period.start, end: period.end, periodId: period.id, edge: resize as "start" | "end", moved: false });
      return;
    }
    if (period) {
      track({ start: period.start, end: period.end, periodId: period.id, moved: false });
      return;
    }
    track({ start: date, end: date, moved: false });
  }

  function extendDrag(date: string) {
    const current = dragRef.current;
    if (!current || (current.periodId && !current.edge)) return;
    const next =
      current.edge === "start" ? { ...current, start: date, moved: true } : { ...current, end: date, moved: true };
    track(next);
  }

  // На тач-экране нет hover, а pointer capture перенаправляет события на ячейку,
  // где началось выделение, поэтому день под пальцем ищем через elementFromPoint.
  function handlePointerMove(event: React.PointerEvent) {
    if (!dragRef.current) return;
    const element = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
    const date = element?.closest<HTMLElement>("[data-day]")?.dataset.day;
    if (date) extendDrag(date);
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    const currentDay = (document.activeElement as HTMLElement | null)?.dataset.day ?? focusedDate;
    if (!currentDay) return;

    const delta = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[event.key];
    if (delta !== undefined) {
      event.preventDefault();
      const next = shiftDate(currentDay, delta);
      if (next.slice(0, 4) !== String(year)) return;
      focusDay(next);
      extendDrag(next);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const active = dragRef.current;
      if (active) {
        track(null);
        void onCommit(active);
        return;
      }
      const period = periodAt(currentDay);
      track(
        period
          ? { start: period.start, end: period.end, periodId: period.id, moved: false }
          : { start: currentDay, end: currentDay, moved: false },
      );
      return;
    }

    if (event.key === "Escape") track(null);
  }

  const selectionStart = drag ? (drag.start < drag.end ? drag.start : drag.end) : null;
  const selectionEnd = drag ? (drag.start < drag.end ? drag.end : drag.start) : null;

  return {
    drag,
    focusedDate,
    setFocusedDate,
    resetFocus,
    selectionStart,
    selectionEnd,
    beginDrag,
    handlePointerMove,
    handleKeyDown,
  };
}
