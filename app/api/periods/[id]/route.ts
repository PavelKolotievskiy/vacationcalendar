import { NextResponse } from "next/server";
import { currentUser } from "@/lib/current-user";
import { deleteVacationPeriod, updateVacationPeriod } from "@/lib/vacation-periods";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });
  const { id } = await params;
  const { start, end } = (await request.json()) as { start?: string; end?: string };
  if (!start || !end) return NextResponse.json({ error: "Нужны даты начала и окончания" }, { status: 400 });
  try {
    const period = await updateVacationPeriod(user.id, id, { start, end });
    return NextResponse.json({
      id: period.id,
      start: period.startDate.toISOString().slice(0, 10),
      end: period.endDate.toISOString().slice(0, 10),
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Не удалось изменить период" }, { status: 409 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });
  const { id } = await params;
  await deleteVacationPeriod(user.id, id);
  return NextResponse.json({ ok: true });
}
