import { NextResponse } from "next/server";
import { currentUser } from "@/lib/current-user";
import { ensureEmploymentProfile, updateEmploymentProfile } from "@/lib/employment-profile";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });
  const profile = await ensureEmploymentProfile(user.id, new Date().toISOString().slice(0, 10));
  return NextResponse.json({
    employmentStart: profile.employmentStart.toISOString().slice(0, 10),
    mainVacationDays: profile.mainVacationDays,
  });
}

export async function PUT(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });
  const body = (await request.json()) as { employmentStart?: string; mainVacationDays?: number };
  if (body.mainVacationDays !== undefined && (body.mainVacationDays < 1 || body.mainVacationDays > 120)) {
    return NextResponse.json({ error: "Длина отпуска должна быть от 1 до 120 дней" }, { status: 400 });
  }
  if (body.employmentStart !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(body.employmentStart)) {
    return NextResponse.json({ error: "Дата трудоустройства должна быть в формате ГГГГ-ММ-ДД" }, { status: 400 });
  }
  const profile = await updateEmploymentProfile(user.id, body);
  return NextResponse.json({
    employmentStart: profile.employmentStart.toISOString().slice(0, 10),
    mainVacationDays: profile.mainVacationDays,
  });
}
