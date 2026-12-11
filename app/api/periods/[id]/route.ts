import { NextResponse } from "next/server";
import { currentUser } from "@/lib/current-user";
import { InvalidPeriodInputError, PeriodOverlapError } from "@/lib/period-input";
import {
  deleteVacationPeriod,
  listVacationPeriods,
  PeriodNotFoundError,
  toPeriodDto,
  updateVacationPeriod,
} from "@/lib/vacation-periods";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });

  const { id } = await params;
  const { start, end } = (await request.json().catch(() => ({}))) as { start?: string; end?: string };
  if (!start || !end) return NextResponse.json({ error: "Нужны даты начала и окончания" }, { status: 400 });

  try {
    await updateVacationPeriod(user.id, id, { start, end });
    // Список целиком: после склейки клиент не должен сам угадывать, какие Периоды исчезли.
    const periods = await listVacationPeriods(user.id);
    return NextResponse.json({ periods: periods.map(toPeriodDto) });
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
