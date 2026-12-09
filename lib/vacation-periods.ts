import { db } from "./db";
import { ensureEmploymentProfile } from "./employment-profile";

export type PeriodInput = { start: string; end: string };

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

async function profileIdFor(userId: string) {
  const profile = await ensureEmploymentProfile(userId, new Date().toISOString().slice(0, 10));
  return profile.id;
}

async function overlaps(profileId: string, start: Date, end: Date, ignoreId?: string) {
  const existing = await db.vacationPeriod.findMany({ where: { profileId, id: ignoreId ? { not: ignoreId } : undefined } });
  return existing.some((period) => start <= period.endDate && period.startDate <= end);
}

export async function listVacationPeriods(userId: string) {
  const profileId = await profileIdFor(userId);
  return db.vacationPeriod.findMany({ where: { profileId }, orderBy: { startDate: "asc" } });
}

export async function createVacationPeriod(userId: string, input: PeriodInput) {
  const profileId = await profileIdFor(userId);
  const start = toDate(input.start);
  const end = toDate(input.end);
  if (start > end) throw new Error("Дата начала позже даты окончания");
  if (await overlaps(profileId, start, end)) throw new Error("Периоды отпуска не должны пересекаться");
  return db.vacationPeriod.create({ data: { profileId, startDate: start, endDate: end } });
}

export async function updateVacationPeriod(userId: string, periodId: string, input: PeriodInput) {
  const profileId = await profileIdFor(userId);
  const start = toDate(input.start);
  const end = toDate(input.end);
  if (start > end) throw new Error("Дата начала позже даты окончания");
  if (await overlaps(profileId, start, end, periodId)) throw new Error("Периоды отпуска не должны пересекаться");
  return db.vacationPeriod.update({ where: { id: periodId, profileId }, data: { startDate: start, endDate: end } });
}

export async function deleteVacationPeriod(userId: string, periodId: string) {
  const profileId = await profileIdFor(userId);
  return db.vacationPeriod.delete({ where: { id: periodId, profileId } });
}
