import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { createUser } from "@/lib/auth";
import { validateEmail, validatePassword } from "@/lib/credentials";

export async function POST(request: Request) {
  const { email, password } = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
  if (!email || !password) {
    return NextResponse.json({ error: "Нужны email и пароль" }, { status: 400 });
  }

  const emailError = validateEmail(email);
  if (emailError) return NextResponse.json({ error: emailError }, { status: 400 });
  const passwordError = validatePassword(password);
  if (passwordError) return NextResponse.json({ error: passwordError }, { status: 400 });

  try {
    const user = await createUser(email, password);
    return NextResponse.json({ id: user.id }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "Такой email уже зарегистрирован" }, { status: 409 });
    }
    return NextResponse.json({ error: "Не удалось создать аккаунт" }, { status: 500 });
  }
}
