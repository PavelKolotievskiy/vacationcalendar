import { redirect } from "next/navigation";
import { currentUser } from "@/lib/current-user";
import { ensureEmploymentProfile } from "@/lib/employment-profile";
import { accruedVacationDays } from "@/lib/vacation-calc";
import { ProfileForm } from "./profile-form";

export const dynamic = "force-dynamic";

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

  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold">Календарь отпусков</h1>
      <p className="mt-2 text-neutral-700">
        Накопленные дни: {accrual.accruedDays} из {accrual.mainVacationDays}
      </p>
      <ProfileForm />
      <p className="mt-4 text-neutral-600">Годовые сетки появятся в билете 3.</p>
    </main>
  );
}
