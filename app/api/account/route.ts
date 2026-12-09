import { NextResponse } from "next/server";
import { deleteAccount } from "@/lib/account";
import { currentUser } from "@/lib/current-user";

export async function DELETE(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });
  const { confirm } = (await request.json()) as { confirm?: string };
  if (confirm !== "DELETE") return NextResponse.json({ error: "Нужно подтверждение DELETE" }, { status: 400 });
  await deleteAccount(user.id);
  const response = NextResponse.json({ ok: true });
  response.cookies.delete("session");
  return response;
}
