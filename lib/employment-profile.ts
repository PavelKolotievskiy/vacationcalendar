import { db } from "./db";

export type EmploymentProfileInput = { employmentStart?: string; mainVacationDays?: number };

export async function ensureEmploymentProfile(userId: string, asOf: string) {
  const existing = await db.employmentProfile.findUnique({ where: { userId } });
  if (existing) return existing;
  const year = new Date(`${asOf}T00:00:00Z`).getUTCFullYear();
  return db.employmentProfile.create({
    data: { userId, employmentStart: new Date(Date.UTC(year, 0, 1)), mainVacationDays: 28 },
  });
}

export async function updateEmploymentProfile(userId: string, input: EmploymentProfileInput) {
  await ensureEmploymentProfile(userId, new Date().toISOString().slice(0, 10));
  return db.employmentProfile.update({
    where: { userId },
    data: {
      ...(input.employmentStart ? { employmentStart: new Date(`${input.employmentStart}T00:00:00Z`) } : {}),
      ...(input.mainVacationDays ? { mainVacationDays: input.mainVacationDays } : {}),
    },
  });
}
