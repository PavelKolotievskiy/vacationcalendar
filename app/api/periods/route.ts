import { NextResponse } from "next/server";
import { currentUser } from "@/lib/current-user";
import { InvalidPeriodInputError, PeriodOverlapError } from "@/lib/period-input";
import { createVacationPeriod, listVacationPeriods, toPeriodDto } from "@/lib/vacation-periods";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });
  const periods = await listVacationPeriods(user.id);
  return NextResponse.json(periods.map(toPeriodDto));
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });

  const { start, end } = (await request.json().catch(() => ({}))) as { start?: string; end?: string };
  if (!start || !end) return NextResponse.json({ error: "Нужны даты начала и окончания" }, { status: 400 });

  try {
    await createVacationPeriod(user.id, { start, end });
    // Список целиком: после склейки клиент не должен сам угадывать, какие Периоды исчезли.
    const periods = await listVacationPeriods(user.id);
    return NextResponse.json({ periods: periods.map(toPeriodDto) }, { status: 201 });
  } catch (error) {
    if (error instanceof InvalidPeriodInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof PeriodOverlapError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: "Не удалось создать период" }, { status: 500 });
  }
}
