"use client";

import { useState } from "react";
import type { YearGrid } from "@/lib/year-grid";

const kindClass: Record<string, string> = {
  working: "border-neutral-300 bg-white text-neutral-900",
  weekend: "border-neutral-200 bg-neutral-100 text-neutral-400",
  holiday: "border-red-300 bg-red-50 text-red-700 font-semibold",
  transferredDayOff: "border-amber-300 bg-amber-50 text-amber-700",
};

export function YearTabs({ grids }: { grids: YearGrid[] }) {
  const [active, setActive] = useState(grids[0]?.year ?? 0);
  const grid = grids.find((candidate) => candidate.year === active) ?? grids[0];
  if (!grid) return null;

  return (
    <section className="mt-4">
      <div className="flex gap-2">
        {grids.map((candidate) => (
          <button
            key={candidate.year}
            type="button"
            className={`border px-3 py-1 ${candidate.year === grid.year ? "bg-neutral-900 text-white" : ""}`}
            onClick={() => setActive(candidate.year)}
          >
            {candidate.year}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        {grid.months.map((month) => (
          <div key={month.month}>
            <h3 className="font-medium">
              {month.month} <span className="text-neutral-500">рабочих дней: {month.workingDays}</span>
            </h3>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {month.days.map((day) => (
                <span
                  key={day.date}
                  data-day={day.date}
                  data-kind={day.kind}
                  className={`border p-1 text-right text-sm ${kindClass[day.kind]}`}
                >
                  {day.dayOfMonth}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-3 text-sm text-neutral-600">
        Красным отмечены праздничные дни, жёлтым перенесённые дни отдыха, серым выходные.
      </p>
    </section>
  );
}
