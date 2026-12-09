import { NextResponse } from "next/server";
import { currentUser } from "@/lib/current-user";
import { periodListText } from "@/lib/export";
import { listVacationPeriods } from "@/lib/vacation-periods";
import { loadProductionCalendar } from "@/lib/production-calendar";
import { buildYearGrid } from "@/lib/year-grid";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });

  const year = new Date().getUTCFullYear();
  const grid = buildYearGrid(loadProductionCalendar(year));
  const periods = (await listVacationPeriods(user.id)).map((period) => ({
    start: period.startDate.toISOString().slice(0, 10),
    end: period.endDate.toISOString().slice(0, 10),
  }));

  return new Response(periodListText({ year, periods }, grid), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "content-disposition": 'attachment; filename="vacations.txt"',
    },
  });
}
