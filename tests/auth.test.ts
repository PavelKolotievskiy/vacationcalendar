import { afterEach, describe, expect, it } from "vitest";
import { db } from "../lib/db";
import { createUser, findUserByEmail, sessionTokenFor, verifyPassword } from "../lib/auth";

afterEach(async () => {
  await db.user.deleteMany({ where: { email: { in: ["pavel@example.com", "other@example.com"] } } });
});

describe("регистрация и вход Пользователя", () => {
  it("регистрация создаёт Пользователя с паролем, хранящимся хешем", async () => {
    const user = await createUser("pavel@example.com", "s3cret-pass");
    const stored = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.passwordHash).not.toContain("s3cret-pass");
    expect(await verifyPassword("s3cret-pass", stored.passwordHash)).toBe(true);
    expect(await verifyPassword("wrong-pass", stored.passwordHash)).toBe(false);
  });

  it("email уникален: повторная регистрация того же email не создаёт второго Пользователя", async () => {
    await createUser("pavel@example.com", "s3cret-pass");
    await expect(createUser("pavel@example.com", "other-pass")).rejects.toThrow();
    expect(await findUserByEmail("pavel@example.com")).not.toBeNull();
  });

  it("сессия указывает на конкретного Пользователя", async () => {
    const user = await createUser("pavel@example.com", "s3cret-pass");
    const session = await sessionTokenFor(user.id);
    const stored = await db.session.findUniqueOrThrow({ where: { id: session.token } });
    expect(stored.userId).toBe(user.id);
  });
});
