import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email";
import { requestPasswordReset } from "@/lib/password-reset";
import { clientAddress, rateLimitAll } from "@/lib/rate-limit";

const REQUESTS_PER_EMAIL = 3;
const REQUESTS_PER_ADDRESS = 30;
const WINDOW_MS = 60 * 60 * 1000;

export async function POST(request: Request) {
  const { email } = (await request.json().catch(() => ({}))) as { email?: string };
  if (!email) return NextResponse.json({ error: "Нужен email" }, { status: 400 });

  const address = clientAddress(request);
  const limit = rateLimitAll([
    { key: `reset:${address}:${email.trim().toLowerCase()}`, limit: REQUESTS_PER_EMAIL, windowMs: WINDOW_MS },
    { key: `reset:${address}`, limit: REQUESTS_PER_ADDRESS, windowMs: WINDOW_MS },
  ]);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Слишком много запросов, попробуйте позже" },
      { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } },
    );
  }

  await requestPasswordReset({ email, sendEmail });
  return NextResponse.json({ ok: true, message: "Если такой email есть, ссылка отправлена" });
}
