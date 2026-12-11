import { db } from "../lib/db";
import { mergeAdjacentPeriods, type StoredPeriod } from "../lib/period-merge";

/**
 * Одноразовая нормализация: склеивает смежные Периоды у всех Пользователей, чтобы
 * статистика не считала один отпуск двумя. Запуск: `npm run db:merge-periods`.
 */
async function mergeProfile(profileId: string) {
  const periods: StoredPeriod[] = await db.vacationPeriod.findMany({
    where: { profileId },
    orderBy: { startDate: "asc" },
  });
  const remaining = [...periods];
  let merged = 0;

  while (remaining.length > 0) {
    const head = remaining.shift()!;
    const result = mergeAdjacentPeriods(remaining, { start: head.startDate, end: head.endDate });
    if (result.absorbedIds.length === 0) continue;

    const absorbed = new Set(result.absorbedIds);
    for (let index = remaining.length - 1; index >= 0; index -= 1) {
      if (absorbed.has(remaining[index].id)) remaining.splice(index, 1);
    }

    await db.$transaction([
      db.vacationPeriod.update({ where: { id: head.id }, data: { startDate: result.start, endDate: result.end } }),
      db.vacationPeriod.deleteMany({ where: { id: { in: result.absorbedIds } } }),
    ]);
    merged += result.absorbedIds.length;
  }

  return merged;
}

async function main() {
  const profiles = await db.employmentProfile.findMany({ select: { id: true } });
  let merged = 0;
  for (const profile of profiles) merged += await mergeProfile(profile.id);
  console.log(`Склеено Периодов: ${merged}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
