"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function ProfileForm() {
  const router = useRouter();
  const [employmentStart, setEmploymentStart] = useState("");
  const [mainVacationDays, setMainVacationDays] = useState(28);
  const [status, setStatus] = useState("");

  useEffect(() => {
    fetch("/api/profile")
      .then((response) => response.json())
      .then((profile) => {
        setEmploymentStart(profile.employmentStart);
        setMainVacationDays(profile.mainVacationDays);
      });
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
    <section className="mt-4 flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2">
        Дата трудоустройства
        <input className="border p-2" type="date" value={employmentStart} onChange={(e) => setEmploymentStart(e.target.value)} />
      </label>
      <label className="flex items-center gap-2">
        Основной отпуск, дней
        <input
          className="border p-2 w-20"
          type="number"
          min={1}
          max={120}
          value={mainVacationDays}
          onChange={(e) => setMainVacationDays(Number(e.target.value))}
        />
      </label>
      <button className="border p-2" type="button" onClick={save}>
        Сохранить профиль
      </button>
      {status ? <span className="text-neutral-600">{status}</span> : null}
    </section>
  );
}
