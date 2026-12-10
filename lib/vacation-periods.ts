import { db } from "./db";
import { ensureEmploymentProfile } from "./employment-profile";
import { parsePeriodInput, PeriodOverlapError, type PeriodInput } from "./period-input";

export type { PeriodInput };

/** Запрошенный Период не найден или принадлежит другому Пользователю: ответ 404. */
export class PeriodNotFoundError extends Error {}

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
  const { start, end } = parsePeriodInput(input);
  if (await overlaps(profileId, start, end)) throw new PeriodOverlapError("Периоды отпуска не должны пересекаться");
  return db.vacationPeriod.create({ data: { profileId, startDate: start, endDate: end } });
}

export async function updateVacationPeriod(userId: string, periodId: string, input: PeriodInput) {
  const profileId = await profileIdFor(userId);
  const { start, end } = parsePeriodInput(input);
  if (await overlaps(profileId, start, end, periodId)) throw new PeriodOverlapError("Периоды отпуска не должны пересекаться");
  const updated = await db.vacationPeriod.updateMany({
    where: { id: periodId, profileId },
    data: { startDate: start, endDate: end },
  });
  if (updated.count === 0) throw new PeriodNotFoundError("Период не найден");
  return db.vacationPeriod.findUniqueOrThrow({ where: { id: periodId } });
}

export async function deleteVacationPeriod(userId: string, periodId: string) {
  const profileId = await profileIdFor(userId);
  const deleted = await db.vacationPeriod.deleteMany({ where: { id: periodId, profileId } });
  if (deleted.count === 0) throw new PeriodNotFoundError("Период не найден");
  return deleted;
}
