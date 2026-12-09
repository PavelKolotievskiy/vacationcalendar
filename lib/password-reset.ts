import { createHash, randomBytes } from "node:crypto";
import { hashPassword } from "./auth";
import { db } from "./db";

const TOKEN_TTL_MS = 1000 * 60 * 30;

export type SendEmail = (to: string, link: string) => Promise<void>;

const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function requestPasswordReset({ email, sendEmail }: { email: string; sendEmail: SendEmail }) {
  const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user) return null;

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);
  await db.passwordReset.create({ data: { userId: user.id, tokenHash: tokenHash(token), expiresAt } });
  await sendEmail(user.email, `/reset-password?token=${token}`);

  return { token, expiresAt };
}

export async function completePasswordReset({ token, password }: { token: string; password: string }) {
  const record = await db.passwordReset.findUnique({ where: { tokenHash: tokenHash(token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new Error("Ссылка больше не действует");
  }

  const passwordHash = await hashPassword(password);
  await db.$transaction([
    db.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    db.session.deleteMany({ where: { userId: record.userId } }),
    db.passwordReset.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    db.passwordReset.deleteMany({ where: { userId: record.userId, id: { not: record.id } } }),
  ]);
}
