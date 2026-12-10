import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("session")?.value;
  if (token) await db.session.deleteMany({ where: { id: token } });
  const response = NextResponse.json({ ok: true });
  response.cookies.delete("session");
  return response;
}
