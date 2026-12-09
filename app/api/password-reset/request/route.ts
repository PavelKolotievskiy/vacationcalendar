import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email";
import { requestPasswordReset } from "@/lib/password-reset";

export async function POST(request: Request) {
  const { email } = (await request.json()) as { email?: string };
  if (!email) return NextResponse.json({ error: "Нужен email" }, { status: 400 });
  await requestPasswordReset({ email, sendEmail });
  return NextResponse.json({ ok: true, message: "Если такой email есть, ссылка отправлена" });
}
