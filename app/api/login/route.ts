import { NextResponse } from "next/server";
import { findUserByEmail, sessionTokenFor, verifyPassword } from "@/lib/auth";
import { clientAddress, rateLimitAll } from "@/lib/rate-limit";

const ATTEMPTS_PER_EMAIL = 10;
const ATTEMPTS_PER_ADDRESS = 50;
const WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  const { email, password } = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
  if (!email || !password) {
    return NextResponse.json({ error: "Нужны email и пароль" }, { status: 400 });
  }

  const address = clientAddress(request);
  const limit = rateLimitAll([
    { key: `login:${address}:${email.trim().toLowerCase()}`, limit: ATTEMPTS_PER_EMAIL, windowMs: WINDOW_MS },
    { key: `login:${address}`, limit: ATTEMPTS_PER_ADDRESS, windowMs: WINDOW_MS },
  ]);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Слишком много попыток входа, попробуйте позже" },
      { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } },
    );
  }

  const user = await findUserByEmail(email);
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ error: "Неверный email или пароль" }, { status: 401 });
  }
  const session = await sessionTokenFor(user.id);
  const response = NextResponse.json({ ok: true });
  response.cookies.set("session", session.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: session.expiresAt,
  });
  return response;
}
