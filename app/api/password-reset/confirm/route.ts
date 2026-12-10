import { NextResponse } from "next/server";
import { validatePassword } from "@/lib/credentials";
import { completePasswordReset } from "@/lib/password-reset";

export async function POST(request: Request) {
  const { token, password } = (await request.json().catch(() => ({}))) as { token?: string; password?: string };
  if (!token || !password) return NextResponse.json({ error: "Нужны токен и новый пароль" }, { status: 400 });

  const passwordError = validatePassword(password);
  if (passwordError) return NextResponse.json({ error: passwordError }, { status: 400 });

  try {
    await completePasswordReset({ token, password });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Не получилось" }, { status: 400 });
  }
}
