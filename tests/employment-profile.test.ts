import { afterEach, describe, expect, it } from "vitest";
import { db } from "../lib/db";
import { createUser } from "../lib/auth";
import { ensureEmploymentProfile, updateEmploymentProfile } from "../lib/employment-profile";

afterEach(async () => {
  await db.user.deleteMany({ where: { email: { in: ["pavel@example.com", "other@example.com"] } } });
});

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

describe("профиль трудоустройства", () => {
  it("при первом открытии создаётся профиль с дефолтами: 1 января текущего года и 28 дней", async () => {
    const user = await createUser("pavel@example.com", "s3cret-pass");
    const profile = await ensureEmploymentProfile(user.id, "2026-09-14");
    expect(profile.mainVacationDays).toBe(28);
    expect(isoDate(profile.employmentStart)).toBe("2026-01-01");
  });

  it("повторное открытие не создаёт второй профиль и не затирает правки", async () => {
    const user = await createUser("pavel@example.com", "s3cret-pass");
    const created = await ensureEmploymentProfile(user.id, "2026-09-14");
    await updateEmploymentProfile(user.id, { employmentStart: "2024-03-15", mainVacationDays: 35 });
    const again = await ensureEmploymentProfile(user.id, "2026-09-14");
    expect(again.id).toBe(created.id);
    expect(isoDate(again.employmentStart)).toBe("2024-03-15");
    expect(again.mainVacationDays).toBe(35);
    expect(await db.employmentProfile.count({ where: { userId: user.id } })).toBe(1);
  });

  it("профиль другого Пользователя не достижим по его id", async () => {
    const pavel = await createUser("pavel@example.com", "s3cret-pass");
    const other = await createUser("other@example.com", "s3cret-pass");
    await ensureEmploymentProfile(pavel.id, "2026-09-14");
    expect(await ensureEmploymentProfile(other.id, "2026-09-14")).not.toMatchObject({ userId: pavel.id });
  });
});
