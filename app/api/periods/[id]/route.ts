import { NextResponse } from "next/server";
import { currentUser } from "@/lib/current-user";
import { InvalidPeriodInputError, PeriodOverlapError } from "@/lib/period-input";
import { deleteVacationPeriod, PeriodNotFoundError, updateVacationPeriod } from "@/lib/vacation-periods";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });

  const { id } = await params;
  const { start, end } = (await request.json().catch(() => ({}))) as { start?: string; end?: string };
  if (!start || !end) return NextResponse.json({ error: "Нужны даты начала и окончания" }, { status: 400 });

  try {
    const period = await updateVacationPeriod(user.id, id, { start, end });
    return NextResponse.json({
      id: period.id,
      start: period.startDate.toISOString().slice(0, 10),
      end: period.endDate.toISOString().slice(0, 10),
    });
  } catch (error) {
    if (error instanceof InvalidPeriodInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof PeriodOverlapError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof PeriodNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ error: "Не удалось изменить период" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });

  const { id } = await params;
  try {
    await deleteVacationPeriod(user.id, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof PeriodNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ error: "Не удалось удалить период" }, { status: 500 });
  }
}
