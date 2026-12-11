"use client";

import { jsPDF } from "jspdf";
import { DEFAULT_JPEG_LAYOUT, jpegCanvasSize, monthPlacement, weekdaySlot } from "@/lib/export-image";
import { WEEKDAYS, type YearGrid } from "@/lib/year-grid";
import { monthName } from "@/lib/month-names";
import { formatRub } from "@/lib/money-format";
import type { YearStats } from "@/lib/vacation-stats";
import { vacationPay } from "@/lib/vacation-pay";
import type { Period } from "./types";

export function ExportPanel({
  grid,
  periods,
  stats,
  salaryValue,
}: {
  grid: YearGrid;
  periods: Period[];
  stats: YearStats;
  salaryValue: number;
}) {
  const periodAt = (date: string) => periods.find((period) => date >= period.start && date <= period.end);

  function downloadJpeg() {
    const layout = DEFAULT_JPEG_LAYOUT;
    const { width, height } = jpegCanvasSize(grid.months.length, layout);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return;

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);

    grid.months.forEach((month, index) => {
      const { left, top } = monthPlacement(index, layout);

      context.fillStyle = "#111111";
      context.font = "14px sans-serif";
      context.fillText(`${monthName(month.month)} (рабочих ${month.workingDays})`, left, top + 14);

      context.font = "11px sans-serif";
      WEEKDAYS.forEach((weekday, weekdayIndex) => {
        context.fillStyle = weekdayIndex >= 5 ? "#737373" : "#525252";
        context.fillText(weekday, left + weekdayIndex * (layout.cell + layout.gap) + 4, top + layout.labelHeight + 12);
      });

      context.font = "12px sans-serif";
      month.days.forEach((day, dayIndex) => {
        const slot = weekdaySlot(month.days[0].date, dayIndex);
        const x = left + slot.column * (layout.cell + layout.gap);
        const y = top + layout.labelHeight + layout.headerHeight + slot.row * (layout.cell + layout.gap);
        const period = periodAt(day.date);
        context.fillStyle = period ? "#bfdbfe" : day.kind === "holiday" ? "#fee2e2" : day.kind === "weekend" ? "#f3f4f6" : "#ffffff";
        context.fillRect(x, y, layout.cell, layout.cell);
        context.strokeStyle = "#d4d4d4";
        context.strokeRect(x, y, layout.cell, layout.cell);
        context.fillStyle = "#111111";
        context.fillText(String(day.dayOfMonth), x + 4, y + 18);
      });
    });

    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/jpeg", 0.9);
    link.download = `vacations-${grid.year}.jpg`;
    link.click();
  }

  function downloadPdf() {
    const lines = [
      `Календарь отпусков ${grid.year} год`,
      ...stats.periods.map(
        (period) =>
          `${period.start} - ${period.end}: выделено ${period.selectedDays}, рабочих ${period.workingDays}, оплачивается ${period.paidDays}${
            salaryValue ? `, отпускные ${formatRub(vacationPay({ salary: salaryValue, paidDays: period.paidDays }))}` : ""
          }`,
      ),
      salaryValue ? `Всего отпускных: ${formatRub(vacationPay({ salary: salaryValue, paidDays: stats.paidDays }))}` : "Суммы не включены: оклад не введён",
    ];

    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 60 + lines.length * 28;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#111111";
    context.font = "18px sans-serif";
    lines.forEach((line, index) => context.fillText(line, 24, 44 + index * 28));

    const pdf = new jsPDF({ unit: "pt", format: "a4" });
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 24, 24, 540, (canvas.height * 540) / canvas.width);
    pdf.save(salaryValue ? `vacations-${grid.year}-with-sums.pdf` : `vacations-${grid.year}.pdf`);
  }

  const buttonClass =
    "rounded-md border border-cal-border bg-white px-3 py-1.5 text-sm text-navy transition-colors hover:border-vacation-ink hover:bg-cal-cell";

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <a className={buttonClass} href={`/api/export/list?year=${grid.year}`} download>
        Скачать список дней
      </a>
      <a className={buttonClass} href={`/api/export/csv?year=${grid.year}`} download>
        Скачать CSV
      </a>
      <button type="button" className={buttonClass} onClick={downloadJpeg}>
        Скачать JPEG
      </button>
      <button type="button" className={buttonClass} onClick={downloadPdf}>
        {salaryValue ? "Скачать PDF с суммами" : "Скачать PDF без сумм"}
      </button>
    </div>
  );
}
