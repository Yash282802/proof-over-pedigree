import { NextResponse } from "next/server";
import { loginApiUser } from "@/lib/auth-store";

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body.email || !body.password) return NextResponse.json({ error: "email and password are required" }, { status: 400 });
  const account = await loginApiUser(body.email, body.password);
  if (!account) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  const response = NextResponse.json({ account });
  response.cookies.set("pop_session", account.id, { httpOnly: true, sameSite: "lax", path: "/" });
  return response;
}
