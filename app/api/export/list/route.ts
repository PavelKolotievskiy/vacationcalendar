import { NextResponse } from "next/server";
import { currentUser } from "@/lib/current-user";
import { periodListText } from "@/lib/export";
import { resolveExportGrid } from "@/lib/export-route";
import { listVacationPeriods } from "@/lib/vacation-periods";

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });

  const resolved = resolveExportGrid(request);
  if (!resolved.ok) return NextResponse.json({ error: resolved.error }, { status: resolved.status });

  const periods = (await listVacationPeriods(user.id)).map((period) => ({
    start: period.startDate.toISOString().slice(0, 10),
    end: period.endDate.toISOString().slice(0, 10),
  }));

  return new Response(periodListText({ year: resolved.year, periods }, resolved.grid), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "content-disposition": `attachment; filename="vacations-${resolved.year}.txt"`,
    },
  });
}
