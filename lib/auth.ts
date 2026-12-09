import argon2 from "argon2";
import { randomUUID } from "node:crypto";
import { db } from "./db";

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return argon2.verify(hash, password);
}

export async function createUser(email: string, password: string) {
  const passwordHash = await hashPassword(password);
  return db.user.create({ data: { email: email.trim().toLowerCase(), passwordHash } });
}

export function findUserByEmail(email: string) {
  return db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
}

export async function sessionTokenFor(userId: string) {
  const token = randomUUID();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await db.session.create({ data: { id: token, userId, expiresAt } });
  return { token, expiresAt };
}
