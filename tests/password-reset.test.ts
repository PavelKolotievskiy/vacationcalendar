import { afterEach, describe, expect, it } from "vitest";
import { db } from "../lib/db";
import { createUser, verifyPassword } from "../lib/auth";
import { completePasswordReset, requestPasswordReset } from "../lib/password-reset";

const emails = ["pavel@example.com", "other@example.com"];

afterEach(async () => {
  await db.user.deleteMany({ where: { email: { in: emails } } });
});

describe("сброс пароля по email", () => {
  it("запрос создаёт одноразовый токен и отправляет письмо", async () => {
    const user = await createUser("pavel@example.com", "s3cret-pass");
    const sent: string[] = [];
    const result = await requestPasswordReset({
      email: "pavel@example.com",
      sendEmail: async (to, link) => {
        sent.push(`${to} ${link}`);
      },
    });

    expect(result).not.toBeNull();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("pavel@example.com");

    const stored = await db.passwordReset.findFirst({ where: { userId: user.id } });
    expect(stored?.tokenHash).toBeTruthy();
    expect(stored?.tokenHash).not.toBe(result?.token);
  });

  it("смена пароля работает один раз и сбрасывает сессии", async () => {
    const user = await createUser("pavel@example.com", "s3cret-pass");
    await db.session.create({ data: { id: "session-1", userId: user.id, expiresAt: new Date("2099-01-01") } });

    const request = await requestPasswordReset({ email: "pavel@example.com", sendEmail: async () => undefined });
    if (!request) throw new Error("нет токена");

    await completePasswordReset({ token: request.token, password: "new-pass" });

    const updated = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(await verifyPassword("new-pass", updated.passwordHash)).toBe(true);
    expect(await db.session.count({ where: { userId: user.id } })).toBe(0);

    await expect(completePasswordReset({ token: request.token, password: "third-pass" })).rejects.toThrow();
  });

  it("ответ не зависит от того, существует ли email", async () => {
    const sent: string[] = [];
    const unknown = await requestPasswordReset({
      email: "ghost@example.com",
      sendEmail: async (to) => {
        sent.push(to);
      },
    });
    expect(unknown).toBeNull();
    expect(sent).toHaveLength(0);
  });
});
