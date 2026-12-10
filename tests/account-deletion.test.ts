import { afterEach, describe, expect, it } from "vitest";
import { db } from "../lib/db";
import { createUser } from "../lib/auth";
import { ensureEmploymentProfile } from "../lib/employment-profile";
import { createVacationPeriod } from "../lib/vacation-periods";
import { deleteAccount } from "../lib/account";

const emails = ["pavel@example.com", "other@example.com"];

afterEach(async () => {
  await db.user.deleteMany({ where: { email: { in: emails } } });
});

describe("удаление аккаунта", () => {
  it("удаляет Пользователя, профиль, Периоды и сессии", async () => {
    const user = await createUser("pavel@example.com", "s3cret-pass");
    const profile = await ensureEmploymentProfile(user.id, "2026-09-14");
    await createVacationPeriod(user.id, { start: "2026-07-01", end: "2026-07-14" });
    await db.session.create({ data: { id: "session-1", userId: user.id, expiresAt: new Date("2099-01-01") } });

    await deleteAccount(user.id);

    expect(await db.user.count({ where: { id: user.id } })).toBe(0);
    expect(await db.employmentProfile.count({ where: { userId: user.id } })).toBe(0);
    expect(await db.vacationPeriod.count({ where: { profileId: profile.id } })).toBe(0);
    expect(await db.session.count({ where: { userId: user.id } })).toBe(0);
    expect(await db.passwordReset.count({ where: { userId: user.id } })).toBe(0);
  });

  it("после удаления входа и сброса пароля для этого email невозможны", async () => {
    const user = await createUser("pavel@example.com", "s3cret-pass");
    await deleteAccount(user.id);

    expect(await db.user.findUnique({ where: { email: "pavel@example.com" } })).toBeNull();
    const { requestPasswordReset } = await import("../lib/password-reset");
    expect(await requestPasswordReset({ email: "pavel@example.com", sendEmail: async () => undefined })).toBeNull();
  });
});
