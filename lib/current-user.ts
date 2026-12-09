import { connection } from "next/server";
import { cookies } from "next/headers";
import { db } from "./db";

export async function currentUser() {
  await connection();
  const token = (await cookies()).get("session")?.value;
  const session = token ? await db.session.findUnique({ where: { id: token } }) : null;
  if (!session || session.expiresAt < new Date()) return null;
  return db.user.findUnique({ where: { id: session.userId } });
}
