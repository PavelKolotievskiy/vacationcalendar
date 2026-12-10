"use client";

import { useCallback, useState } from "react";
import type { Period } from "./types";

export type PeriodSave = { start: string; end: string; periodId?: string };

/**
 * Единственный владелец списка Периодов на клиенте: данные приходят с сервера,
 * а сохранение, удаление и текст ошибки живут здесь, а не в компоненте.
 */
export function useVacationPeriods(initialPeriods: Period[]) {
  const [periods, setPeriods] = useState<Period[]>(initialPeriods);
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

    const body = (await response.json()) as Period | { error?: string };
    if (!response.ok) {
      setError("error" in body ? body.error ?? "" : "Не удалось сохранить");
      return;
    }

    const saved = body as Period;
    setError("");
    setPeriods((current) =>
      periodId ? current.map((period) => (period.id === periodId ? saved : period)) : [...current, saved],
    );
  }, []);

  const remove = useCallback(async (periodId: string) => {
    const response = await fetch(`/api/periods/${periodId}`, { method: "DELETE" });
    if (!response.ok) {
      setError("Не удалось удалить Период");
      return;
    }

    setError("");
    setPeriods((current) => current.filter((period) => period.id !== periodId));
  }, []);

  return { periods, error, save, remove };
}
