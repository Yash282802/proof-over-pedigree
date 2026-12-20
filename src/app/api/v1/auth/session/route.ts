import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth-store";

export async function GET() {
  const jar = await cookies();
  const account = getApiUser(jar.get("pop_session")?.value);
  if (!account) return NextResponse.json({ account: null }, { status: 401 });
  return NextResponse.json({ account });
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete("pop_session");
  return response;
}
