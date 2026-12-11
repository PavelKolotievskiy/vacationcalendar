"use client";

import { useCallback, useState } from "react";
import type { Period } from "./types";

export type PeriodSave = { start: string; end: string; periodId?: string };

/** Порядок списка задаёт клиент, а не история сохранений: Периоды всегда по дате начала. */
const byStart = (periods: Period[]) =>
  [...periods].sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));

/**
 * Единственный владелец списка Периодов на клиенте: данные приходят с сервера,
 * а сохранение, удаление и текст ошибки живут здесь, а не в компоненте.
 */
export function useVacationPeriods(initialPeriods: Period[]) {
  const [periods, setPeriods] = useState<Period[]>(() => byStart(initialPeriods));
  const [error, setError] = useState("");

  const save = useCallback(async ({ start, end, periodId }: PeriodSave) => {
    const ordered = start <= end ? { start, end } : { start: end, end: start };
    const response = periodId
      ? await fetch(`/api/periods/${periodId}`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(ordered),
        })
      : await fetch("/api/periods", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(ordered),
        });

    const body = (await response.json()) as { periods?: Period[]; error?: string };
    if (!response.ok) {
      setError(body.error ?? "Не удалось сохранить");
      return;
    }

    // Сервер отдаёт весь список: после склейки поглощённые Периоды исчезают сами.
    setError("");
    setPeriods(byStart(body.periods ?? []));
  }, []);

  const remove = useCallback(async (periodId: string) => {
    const response = await fetch(`/api/periods/${periodId}`, { method: "DELETE" });
    if (!response.ok) {
      setError("Не удалось удалить Период");
      return;
    }

    setError("");
    setPeriods((current) => byStart(current.filter((period) => period.id !== periodId)));
  }, []);

  return { periods, error, save, remove };
}
