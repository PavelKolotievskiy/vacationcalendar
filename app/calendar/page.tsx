import { redirect } from "next/navigation";
import { currentUser } from "@/lib/current-user";
import { ensureEmploymentProfile } from "@/lib/employment-profile";
import { accruedVacationDays } from "@/lib/vacation-calc";
import { listVacationPeriods } from "@/lib/vacation-periods";
import { loadProductionCalendar, MissingProductionCalendarError } from "@/lib/production-calendar";
import { buildYearGrid, type YearGrid } from "@/lib/year-grid";
import { VacationGrid, type CalendarSource } from "./vacation-grid";

// Страница зависит от сессии и данных Пользователя, поэтому статической оболочки
// у неё нет: разрешаем блокирующий рендер вместо обязательного <Suspense>.
export const instant = false;

export default async function CalendarPage() {
  const user = await currentUser();
  if (!user) redirect("/login");

  const today = new Date().toISOString().slice(0, 10);
  const profile = await ensureEmploymentProfile(user.id, today);
  const accrual = accruedVacationDays({
    employmentStart: profile.employmentStart.toISOString().slice(0, 10),
    mainVacationDays: profile.mainVacationDays,
    asOf: today,
  });

  const periods = await listVacationPeriods(user.id);
  const initialPeriods = periods.map((period) => ({
    id: period.id,
    start: period.startDate.toISOString().slice(0, 10),
    end: period.endDate.toISOString().slice(0, 10),
  }));

  const currentYear = Number(today.slice(0, 4));
  const grids: YearGrid[] = [];
  const calendarSources: CalendarSource[] = [];
  const missingYears: number[] = [];
  for (const year of [currentYear, currentYear + 1]) {
    try {
      const calendar = loadProductionCalendar(year);
      const grid = buildYearGrid(calendar);
      grids.push(grid);
      calendarSources.push({
        year,
        holidays: calendar.holidays,
        additionalDaysOff: calendar.additionalDaysOff,
        months: grid.months,
        transferDecree: calendar.transferDecree,
        totalWorkingDays: calendar.totalWorkingDays,
        totalHours: calendar.totalHours,
        preholidayShortened: calendar.preholidayShortened,
      });
    } catch (error) {
      if (error instanceof MissingProductionCalendarError) missingYears.push(year);
      else throw error;
    }
  }

  return (
    <main className="mx-auto w-full max-w-[1344px] p-6 sm:p-8">
      {missingYears.length > 0 ? (
        <p className="mb-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
          Нет данных производственного календаря на {missingYears.join(", ")} год. Расчёты для этих годов недоступны.
        </p>
      ) : null}

      <VacationGrid
        grids={grids}
        calendars={calendarSources}
        initialPeriods={initialPeriods}
        profile={{
          employmentStart: profile.employmentStart.toISOString().slice(0, 10),
          mainVacationDays: profile.mainVacationDays,
          asOf: today,
        }}
        accrued={{ accruedDays: accrual.accruedDays, mainVacationDays: accrual.mainVacationDays }}
      />
    </main>
  );
}
