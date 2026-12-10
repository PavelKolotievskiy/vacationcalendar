"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { mondayFirstOffset, WEEKDAYS, type YearGrid } from "@/lib/year-grid";
import { DEFAULT_JPEG_LAYOUT, jpegCanvasSize, monthPlacement, weekdaySlot } from "@/lib/export-image";
import { periodsWithinYears, periodOverlapsYear } from "@/lib/vacation-calc";
import { yearVacationStats } from "@/lib/vacation-stats";
import { vacationWarnings } from "@/lib/vacation-warnings";
import { averageDailyEarnings, vacationPay } from "@/lib/vacation-pay";
import { rankMonths, periodEconomics } from "@/lib/month-economics";
import { jsPDF } from "jspdf";

type Period = { id: string; start: string; end: string };

export type CalendarSource = { year: number; holidays: string[]; additionalDaysOff: string[] };

type Profile = { employmentStart: string; mainVacationDays: number; asOf: string };

type Drag = { start: string; end: string; periodId?: string; edge?: "start" | "end"; moved: boolean };

const formatRub = (value: number) =>
  `${value
    .toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .replace(/\u00a0/g, " ")} ₽`;

const kindClass: Record<string, string> = {
  working: "border-neutral-300 bg-white",
  weekend: "border-neutral-200 bg-neutral-100 text-neutral-400",
  holiday: "border-red-300 bg-red-50 text-red-700 font-semibold",
  transferredDayOff: "border-amber-300 bg-amber-50 text-amber-700",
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
  const [error, setError] = useState("");
  const [salary, setSalary] = useState("");
  const router = useRouter();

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

  const applyPeriods = useCallback((next: Period[]) => setPeriods(next), []);

  useEffect(() => {
    if (!drag || !grid) return;
    const activeDrag = drag;

    async function finish() {
      if (activeDrag.periodId && !activeDrag.edge && !activeDrag.moved) {
        const response = await fetch(`/api/periods/${activeDrag.periodId}`, { method: "DELETE" });
        if (response.ok) {
          applyPeriods(periods.filter((period) => period.id !== activeDrag.periodId));
        }
        setDrag(null);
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
        setDrag(null);
        return;
      }

      const saved = body as Period;
      setError("");
      applyPeriods(
        activeDrag.periodId
          ? periods.map((period) => (period.id === activeDrag.periodId ? saved : period))
          : [...periods, saved],
      );
      setDrag(null);
    }

    window.addEventListener("mouseup", finish, { once: true });
    return () => window.removeEventListener("mouseup", finish);
  }, [drag, periods, grid, applyPeriods]);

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
      context.fillText(`${month.month} (рабочих ${month.workingDays})`, left, top + 14);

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
          `${period.start} - ${period.end}: выделено ${period.selectedDays}, оплачивается ${period.paidDays}${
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

  if (!grid) return null;

  const salaryValue = Number(salary);
  const salaryError =
    salary !== "" && (!Number.isFinite(salaryValue) || salaryValue <= 0) ? "Оклад должен быть положительным числом" : "";

  const monthRanking = salaryValue
    ? rankMonths({ salary: salaryValue, months: grid.months, holidays: lookupCalendar(grid.year).holidays })
    : [];

  const countedPeriods = periodsWithinYears(
    periods.map((period) => ({ start: period.start, end: period.end })),
    calendars.map((calendar) => calendar.year),
  );

  const stats = yearVacationStats(
    { year: grid.year, periods: countedPeriods },
    lookupCalendar,
  );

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

  function periodAt(date: string) {
    return periods.find((period) => date >= period.start && date <= period.end);
  }

  function beginDrag(date: string, event: React.MouseEvent) {
    if (event.button !== 0) return;
    event.preventDefault();
    const period = periodAt(date);
    const resize = (event.target as HTMLElement).dataset.resize;
    if (period && resize) {
      setDrag({ start: period.start, end: period.end, periodId: period.id, edge: resize as "start" | "end", moved: false });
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
      if (!current || (current.periodId && !current.edge)) return current;
      if (current.edge === "start") return { ...current, start: date, moved: true };
      return { ...current, end: date, moved: true };
    });
  }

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

      <div className="mt-4 grid grid-cols-1 items-start gap-4 md:grid-cols-3">
        {grid.months.map((month) => {
          const offset = mondayFirstOffset(month.days[0].date);
          return (
            <div key={month.month} data-month-block={month.month}>
              <h3 className="font-medium">
                {month.month} <span className="text-neutral-500">рабочих дней: {month.workingDays}</span>
              </h3>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {WEEKDAYS.map((weekday, index) => (
                  <span
                    key={`${month.month}-weekday-${weekday}`}
                    className={`p-1 text-center text-xs ${index >= 5 ? "text-neutral-400" : "text-neutral-500"}`}
                  >
                    {weekday}
                  </span>
                ))}
                {Array.from({ length: offset }, (_, index) => (
                  <span key={`${month.month}-offset-${index}`} aria-hidden="true" className="p-1" />
                ))}
                {month.days.map((day, dayIndex) => {
                  const period = periodAt(day.date);
                  const selected =
                    selectionStart !== null &&
                    selectionEnd !== null &&
                    day.date >= selectionStart &&
                    day.date <= selectionEnd;
                  const isEdge = period && (day.date === period.start || day.date === period.end);
                  return (
                    <span
                      key={day.date}
                      data-day={day.date}
                      data-kind={day.kind}
                      data-period={period?.id}
                      data-selected={selected ? "true" : undefined}
                      data-column={weekdaySlot(month.days[0].date, dayIndex).column + 1}
                      aria-label={`${day.dayOfMonth} ${month.month}${day.kind === "holiday" ? ", праздничный день" : day.kind === "weekend" ? ", выходной" : day.kind === "transferredDayOff" ? ", перенесённый выходной" : ""}`}
                      onMouseDown={(event) => beginDrag(day.date, event)}
                      onMouseEnter={() => extendDrag(day.date)}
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
          );
        })}
      </div>

      <section className="mt-4 border p-3">
        <h2 className="font-medium">Статистика {grid.year} года</h2>
        <p className="mt-1">{`Выделено ${stats.selectedDays} дней, оплачивается ${stats.paidDays}`}</p>
        {stats.periods.length > 0 ? (
          <ul className="mt-2 space-y-1 text-sm">
            {stats.periods.map((period) => (
              <li key={`${period.start}-${period.end}`}>
                {`${period.start} — ${period.end}: выделено ${period.selectedDays}, оплачивается ${period.paidDays}${
                  period.holidaysInside > 0 ? `, праздничных дней внутри ${period.holidaysInside}` : ""
                }`}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-neutral-600">Периодов отпуска пока нет.</p>
        )}
        {selectionHint ? <p className="mt-2 text-sm text-blue-700">{selectionHint}</p> : null}
      </section>

      <section className="mt-4 border p-3">
        <h2 className="font-medium">Оклад</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Введи месячный оклад, чтобы увидеть отпускные. Он остаётся в этом браузере и никуда не отправляется.
        </p>
        <div className="mt-2 flex items-center gap-3">
          <input
            className="border p-2 w-40"
            type="number"
            min={1}
            value={salary}
            onChange={(event) => setSalary(event.target.value)}
            placeholder="Оклад, ₽"
            data-salary
          />
          <span className="text-sm text-neutral-600">
            {salaryError || (salaryValue ? `средний дневной заработок ${formatRub(averageDailyEarnings(salaryValue))}` : "")}
          </span>
        </div>
        {salaryValue ? (
          <div className="mt-2 space-y-1 text-sm">
            <p className="font-medium">Отпускные и потеря по каждому Периоду</p>
            <ul className="space-y-1">
              {stats.periods.map((period) => {
                const economics = periodEconomics({
                  salary: salaryValue,
                  period,
                  months: grid.months,
                  holidays: lookupCalendar(grid.year).holidays,
                });
                return (
                  <li key={`pay-${period.start}-${period.end}`} data-period-economics={period.start}>
                    {`${period.start} — ${period.end}: отпускные ${formatRub(economics.vacationPay)}, потеря ${formatRub(economics.loss)}`}
                  </li>
                );
              })}
            </ul>
            <p>{`Всего отпускных: ${formatRub(vacationPay({ salary: salaryValue, paidDays: stats.paidDays }))}`}</p>
            <p className="pt-2 font-medium">Если взять отпуск на весь месяц</p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-neutral-600">Без оклада денежные расчёты не показываются.</p>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
          {monthRanking.map((economics, index) => (
                <div
                  key={economics.month}
                  data-month={economics.month}
                  className={`border p-2 text-sm ${index === 0 ? "border-red-400 bg-red-50" : index >= 9 ? "border-green-400 bg-green-50" : "border-neutral-200"}`}
                >
                  <div className="font-medium">{economics.month}</div>
                  <div>{`рабочих дней: ${economics.workingDays}`}</div>
                  <div>{`стоимость рабочего дня: ${formatRub(economics.costOfWorkingDay)}`}</div>
                  <div>{`потеря: ${formatRub(economics.loss)}`}</div>
                </div>
              ))}
        </div>
        {salaryValue ? (
          <p className="mt-2 text-sm text-neutral-600">
            Худший месяц {monthRanking[0]?.month}: потеря {formatRub(monthRanking[0]?.loss ?? 0)}. Суммы до налога; после НДФЛ 13% примерно {formatRub((monthRanking[0]?.loss ?? 0) * 0.87)}. Метод: стоимость рабочего дня = Оклад / рабочие дни месяца, отпускные = Оклад / 29,3 на оплачиваемые дни.
          </p>
        ) : null}
      </section>

      <div className="mt-4 flex flex-wrap gap-2">
        <a className="border px-3 py-1" href={`/api/export/list?year=${grid.year}`} download>
          Скачать список дней
        </a>
        <a className="border px-3 py-1" href={`/api/export/csv?year=${grid.year}`} download>
          Скачать CSV
        </a>
        <button type="button" className="border px-3 py-1" onClick={downloadJpeg}>
          Скачать JPEG
        </button>
        <button type="button" className="border px-3 py-1" onClick={downloadPdf}>
          {salaryValue ? "Скачать PDF с суммами" : "Скачать PDF без сумм"}
        </button>
      </div>

      <section className="mt-4 border border-red-200 p-3">
        <h2 className="font-medium text-red-700">Удаление аккаунта</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Удалит Пользователя, профиль, Периоды отпуска и сессии. Отменить нельзя.
        </p>
        <button
          type="button"
          className="mt-2 border border-red-400 bg-red-50 px-3 py-1 text-red-700"
          onClick={async () => {
            const response = await fetch("/api/account", {
              method: "DELETE",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ confirm: window.confirm("Удалить аккаунт со всеми данными?") ? "DELETE" : "" }),
            });
            if (response.ok) router.push("/login");
          }}
        >
          Удалить аккаунт
        </button>
      </section>

      <p className="mt-3 text-sm text-neutral-600">
        Перетащи по дням, чтобы отметить отпуск. Клик по отмеченному удаляет его, тяга за синюю грань меняет границу.
        Красным праздники, жёлтым перенесённые дни отдыха, серым выходные.
      </p>
    </section>
  );
}
