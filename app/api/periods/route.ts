import { NextResponse } from "next/server";
import { currentUser } from "@/lib/current-user";
import { InvalidPeriodInputError, PeriodOverlapError } from "@/lib/period-input";
import { createVacationPeriod, listVacationPeriods } from "@/lib/vacation-periods";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });
  const periods = await listVacationPeriods(user.id);
  return NextResponse.json(
    periods.map((period) => ({
      id: period.id,
      start: period.startDate.toISOString().slice(0, 10),
      end: period.endDate.toISOString().slice(0, 10),
    })),
  );
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });

  const { start, end } = (await request.json().catch(() => ({}))) as { start?: string; end?: string };
  if (!start || !end) return NextResponse.json({ error: "Нужны даты начала и окончания" }, { status: 400 });

  try {
    const period = await createVacationPeriod(user.id, { start, end });
    return NextResponse.json(
      { id: period.id, start: period.startDate.toISOString().slice(0, 10), end: period.endDate.toISOString().slice(0, 10) },
      { status: 201 },
    );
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
