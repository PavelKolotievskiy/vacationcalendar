import { redirect } from "next/navigation";
import { currentUser } from "@/lib/current-user";
import { ensureEmploymentProfile } from "@/lib/employment-profile";
import { accruedVacationDays, periodsWithinYears } from "@/lib/vacation-calc";
import { listVacationPeriods } from "@/lib/vacation-periods";
import { vacationWarnings, type VacationWarning } from "@/lib/vacation-warnings";
import { loadProductionCalendar, MissingProductionCalendarError } from "@/lib/production-calendar";
import { buildYearGrid, type YearGrid } from "@/lib/year-grid";
import { ProfileForm } from "./profile-form";
import { VacationGrid, type CalendarSource } from "./vacation-grid";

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
      grids.push(buildYearGrid(calendar));
      calendarSources.push({ year, holidays: calendar.holidays, additionalDaysOff: calendar.additionalDaysOff });
    } catch (error) {
      if (error instanceof MissingProductionCalendarError) missingYears.push(year);
      else throw error;
    }
  }

  const countedPeriods = periodsWithinYears(
    initialPeriods,
    calendarSources.map((calendar) => calendar.year),
  );

  const periodsInYear = (year: number) =>
    countedPeriods.filter((period) => Number(period.start.slice(0, 4)) === year).map((period) => ({ start: period.start, end: period.end }));

  const initialWarnings: VacationWarning[] =
    grids.length === 0
      ? []
      : vacationWarnings(
          {
            year: currentYear,
            asOf: today,
            profile: {
              employmentStart: profile.employmentStart.toISOString().slice(0, 10),
              mainVacationDays: profile.mainVacationDays,
            },
            periods: periodsInYear(currentYear),
            previousYearPeriods: periodsInYear(currentYear - 1),
          },
          loadProductionCalendar,
        );

  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold">Календарь отпусков</h1>
      <p className="mt-2 text-neutral-700">
        Накопленные дни: {accrual.accruedDays} из {accrual.mainVacationDays}
      </p>
      <ProfileForm />
      {missingYears.length > 0 ? (
        <p className="mt-4 border border-red-300 bg-red-50 p-3 text-red-700">
          Нет данных производственного календаря на {missingYears.join(", ")} год. Расчёты для этих годов недоступны.
        </p>
      ) : null}

      <VacationGrid
          grids={grids}
          calendars={calendarSources}
          initialPeriods={initialPeriods}
          initialWarnings={initialWarnings}
          profile={{
            employmentStart: profile.employmentStart.toISOString().slice(0, 10),
            mainVacationDays: profile.mainVacationDays,
            asOf: today,
          }}
        />
    </main>
  );
}
