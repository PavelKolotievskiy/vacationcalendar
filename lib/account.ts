import { db } from "./db";

export async function deleteAccount(userId: string) {
  await db.user.delete({ where: { id: userId } });
}
