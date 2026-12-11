"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function ProfileForm() {
  const router = useRouter();
  const [employmentStart, setEmploymentStart] = useState("");
  const [mainVacationDays, setMainVacationDays] = useState(28);
  const [status, setStatus] = useState("");
  // Профиль приходит асинхронно: если Пользователь уже правит поля, поздний ответ
  // не должен затирать введённое.
  const edited = useRef(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/profile")
      .then((response) => response.json())
      .then((profile) => {
        if (cancelled || edited.current) return;
        if (typeof profile.employmentStart === "string") setEmploymentStart(profile.employmentStart);
        if (typeof profile.mainVacationDays === "number") setMainVacationDays(profile.mainVacationDays);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function save() {
    const response = await fetch("/api/profile", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ employmentStart, mainVacationDays }),
    });
    if (response.ok) {
      setStatus("Сохранено");
      router.refresh();
      return;
    }
    const body = (await response.json()) as { error?: string };
    setStatus(body.error ?? "Не сохранилось");
  }

  return (
    <section className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-card-border bg-white p-4 text-sm shadow-[0_1px_2px_rgba(16,24,40,0.05)]">
      <label className="flex items-center gap-2">
        Дата трудоустройства
        <input
          className="rounded-md border border-cal-border px-2 py-1.5 focus-visible:border-vacation-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-vacation-ink/30"
          type="date"
          value={employmentStart}
          onChange={(e) => {
            edited.current = true;
            setEmploymentStart(e.target.value);
          }}
        />
      </label>
      <label className="flex items-center gap-2">
        Основной отпуск, дней
        <input
          className="w-20 rounded-md border border-cal-border px-2 py-1.5 focus-visible:border-vacation-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-vacation-ink/30"
          type="number"
          min={1}
          max={120}
          value={mainVacationDays}
          onChange={(e) => {
            edited.current = true;
            setMainVacationDays(Number(e.target.value));
          }}
        />
      </label>
      <button
        className="rounded-md bg-navy-band px-3 py-1.5 text-sm font-medium text-white hover:bg-navy"
        type="button"
        onClick={save}
      >
        Сохранить профиль
      </button>
      {status ? <span className="text-muted">{status}</span> : null}
    </section>
  );
}
