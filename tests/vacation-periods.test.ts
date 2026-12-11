import { afterEach, describe, expect, it } from "vitest";
import { db } from "../lib/db";
import { createUser } from "../lib/auth";
import { ensureEmploymentProfile } from "../lib/employment-profile";
import { createVacationPeriod, deleteVacationPeriod, listVacationPeriods, updateVacationPeriod } from "../lib/vacation-periods";

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

async function newUser(email: string) {
  const user = await createUser(email, "s3cret-pass");
  await ensureEmploymentProfile(user.id, "2026-09-14");
  return user;
}

afterEach(async () => {
  await db.user.deleteMany({ where: { email: { in: ["pavel@example.com", "other@example.com"] } } });
});

describe("Периоды отпуска Пользователя", () => {
  it("созданный Период возвращается после перезагрузки", async () => {
    const user = await newUser("pavel@example.com");
    const period = await createVacationPeriod(user.id, { start: "2026-07-01", end: "2026-07-14" });
    const stored = await listVacationPeriods(user.id);
    expect(stored.map((p) => [isoDate(p.startDate), isoDate(p.endDate)])).toEqual([["2026-07-01", "2026-07-14"]]);
    expect(period.id).toBe(stored[0].id);
  });

  it("изменение границ Периода сохраняет его тем же Периодом", async () => {
    const user = await newUser("pavel@example.com");
    const period = await createVacationPeriod(user.id, { start: "2026-07-01", end: "2026-07-14" });
    const updated = await updateVacationPeriod(user.id, period.id, { start: "2026-07-06", end: "2026-07-14" });
    expect(updated.id).toBe(period.id);
    expect(isoDate(updated.startDate)).toBe("2026-07-06");
  });

  it("пересекающийся Период не создаётся", async () => {
    const user = await newUser("pavel@example.com");
    await createVacationPeriod(user.id, { start: "2026-07-01", end: "2026-07-14" });
    await expect(createVacationPeriod(user.id, { start: "2026-07-10", end: "2026-07-20" })).rejects.toThrow();
    expect(await listVacationPeriods(user.id)).toHaveLength(1);
  });

  it("однодневный Период создаётся", async () => {
    const user = await newUser("pavel@example.com");
    const period = await createVacationPeriod(user.id, { start: "2026-12-31", end: "2026-12-31" });
    expect(isoDate(period.endDate)).toBe("2026-12-31");
  });

  it("Периоды одного Пользователя не видны другому", async () => {
    const pavel = await newUser("pavel@example.com");
    const other = await newUser("other@example.com");
    await createVacationPeriod(pavel.id, { start: "2026-07-01", end: "2026-07-14" });
    expect(await listVacationPeriods(other.id)).toHaveLength(0);
  });

  it("удаление Периода убирает его", async () => {
    const user = await newUser("pavel@example.com");
    const period = await createVacationPeriod(user.id, { start: "2026-07-01", end: "2026-07-14" });
    await deleteVacationPeriod(user.id, period.id);
    expect(await listVacationPeriods(user.id)).toHaveLength(0);
  });
});

describe("склейка смежных Периодов", () => {
  const ranges = async (userId: string) =>
    (await listVacationPeriods(userId)).map((period) => [isoDate(period.startDate), isoDate(period.endDate)]);

  it("два выделения подряд дают один Период с id второго", async () => {
    const user = await newUser("pavel@example.com");
    await createVacationPeriod(user.id, { start: "2026-07-01", end: "2026-07-05" });
    const second = await createVacationPeriod(user.id, { start: "2026-07-06", end: "2026-07-10" });

    const stored = await listVacationPeriods(user.id);
    expect(stored).toHaveLength(1);
    expect(stored[0].id).toBe(second.id);
    expect(await ranges(user.id)).toEqual([["2026-07-01", "2026-07-10"]]);
  });

  it("склеивает по цепочке, поглощённых Периодов не остаётся", async () => {
    const user = await newUser("pavel@example.com");
    await createVacationPeriod(user.id, { start: "2026-07-01", end: "2026-07-05" });
    await createVacationPeriod(user.id, { start: "2026-07-11", end: "2026-07-15" });
    await createVacationPeriod(user.id, { start: "2026-07-06", end: "2026-07-10" });

    expect(await ranges(user.id)).toEqual([["2026-07-01", "2026-07-15"]]);
  });

  it("изменение границы склеивает с соседом и сохраняет id редактируемого", async () => {
    const user = await newUser("pavel@example.com");
    await createVacationPeriod(user.id, { start: "2026-07-01", end: "2026-07-05" });
    const second = await createVacationPeriod(user.id, { start: "2026-07-11", end: "2026-07-15" });

    const updated = await updateVacationPeriod(user.id, second.id, { start: "2026-07-06", end: "2026-07-15" });
    expect(updated.id).toBe(second.id);
    expect(await ranges(user.id)).toEqual([["2026-07-01", "2026-07-15"]]);
  });

  it("пересечение по-прежнему отклоняется и ничего не меняет", async () => {
    const user = await newUser("pavel@example.com");
    await createVacationPeriod(user.id, { start: "2026-07-01", end: "2026-07-05" });
    await expect(createVacationPeriod(user.id, { start: "2026-07-04", end: "2026-07-10" })).rejects.toThrow();

    expect(await ranges(user.id)).toEqual([["2026-07-01", "2026-07-05"]]);
  });

  it("склейка работает через границу года", async () => {
    const user = await newUser("pavel@example.com");
    await createVacationPeriod(user.id, { start: "2026-12-29", end: "2026-12-31" });
    await createVacationPeriod(user.id, { start: "2027-01-01", end: "2027-01-02" });

    expect(await ranges(user.id)).toEqual([["2026-12-29", "2027-01-02"]]);
  });
});
