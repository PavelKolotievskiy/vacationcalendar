import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const token = (await cookies()).get("session")?.value;
  const session = token ? await db.session.findUnique({ where: { id: token } }) : null;
  if (!session || session.expiresAt < new Date()) {
    redirect("/login");
  }
  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold">Календарь отпусков</h1>
      <p className="mt-2 text-neutral-600">Годовые сетки появятся в билете 3.</p>
    </main>
  );
}
