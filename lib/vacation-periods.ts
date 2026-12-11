import { type Prisma } from "@prisma/client";
import { db } from "./db";
import { ensureEmploymentProfile } from "./employment-profile";
import { mergeAdjacentPeriods, type StoredPeriod } from "./period-merge";
import { parsePeriodInput, PeriodOverlapError, type PeriodInput } from "./period-input";

export type { PeriodInput };

/** Запрошенный Период не найден или принадлежит другому Пользователю: ответ 404. */
export class PeriodNotFoundError extends Error {}

export type PeriodDto = { id: string; start: string; end: string };

export const toPeriodDto = (period: { id: string; startDate: Date; endDate: Date }): PeriodDto => ({
  id: period.id,
  start: period.startDate.toISOString().slice(0, 10),
  end: period.endDate.toISOString().slice(0, 10),
});

async function profileIdFor(userId: string) {
  const profile = await ensureEmploymentProfile(userId, new Date().toISOString().slice(0, 10));
  return profile.id;
}

const overlaps = (periods: StoredPeriod[], start: Date, end: Date) =>
  periods.some((period) => start <= period.endDate && period.startDate <= end);

export async function listVacationPeriods(userId: string) {
  const profileId = await profileIdFor(userId);
  return db.vacationPeriod.findMany({ where: { profileId }, orderBy: { startDate: "asc" } });
}

/** Период, поглотивший смежные: общий диапазон, выживший `id` — у создаваемого Периода. */
async function deleteAbsorbed(tx: Prisma.TransactionClient, profileId: string, absorbedIds: string[]) {
  if (absorbedIds.length === 0) return;
  await tx.vacationPeriod.deleteMany({ where: { profileId, id: { in: absorbedIds } } });
}

export async function createVacationPeriod(userId: string, input: PeriodInput) {
  const profileId = await profileIdFor(userId);
  const { start, end } = parsePeriodInput(input);

  return db.$transaction(async (tx) => {
    const existing = await tx.vacationPeriod.findMany({ where: { profileId } });
    if (overlaps(existing, start, end)) throw new PeriodOverlapError("Периоды отпуска не должны пересекаться");

    const merged = mergeAdjacentPeriods(existing, { start, end });
    const created = await tx.vacationPeriod.create({
      data: { profileId, startDate: merged.start, endDate: merged.end },
    });
    await deleteAbsorbed(tx, profileId, merged.absorbedIds);
    return created;
  });
}

export async function updateVacationPeriod(userId: string, periodId: string, input: PeriodInput) {
  const profileId = await profileIdFor(userId);
  const { start, end } = parsePeriodInput(input);

  return db.$transaction(async (tx) => {
    const target = await tx.vacationPeriod.findFirst({ where: { id: periodId, profileId } });
    if (!target) throw new PeriodNotFoundError("Период не найден");

    const existing = await tx.vacationPeriod.findMany({ where: { profileId, id: { not: periodId } } });
    if (overlaps(existing, start, end)) throw new PeriodOverlapError("Периоды отпуска не должны пересекаться");

    const merged = mergeAdjacentPeriods(existing, { start, end });
    const updated = await tx.vacationPeriod.update({
      where: { id: periodId },
      data: { startDate: merged.start, endDate: merged.end },
    });
    await deleteAbsorbed(tx, profileId, merged.absorbedIds);
    return updated;
  });
}

export async function deleteVacationPeriod(userId: string, periodId: string) {
  const profileId = await profileIdFor(userId);
  const deleted = await db.vacationPeriod.deleteMany({ where: { id: periodId, profileId } });
  if (deleted.count === 0) throw new PeriodNotFoundError("Период не найден");
  return deleted;
}
