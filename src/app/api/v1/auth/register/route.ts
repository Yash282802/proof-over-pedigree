import { NextResponse } from "next/server";
import { registerApiUser } from "@/lib/auth-store";
import type { PortalRole } from "@/lib/types";

const roles: PortalRole[] = ["applicant", "company", "evaluator", "reviewer", "admin"];

export async function POST(request: Request) {
  let body: { email?: string; password?: string; role?: PortalRole };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body.email || !body.password || !body.role || !roles.includes(body.role)) {
    return NextResponse.json({ error: "email, password, and role are required" }, { status: 400 });
  }
  const account = await registerApiUser(body.email, body.password, body.role);
  if (!account) return NextResponse.json({ error: "Account already exists" }, { status: 409 });
  const response = NextResponse.json({ account }, { status: 201 });
  response.cookies.set("pop_session", account.id, { httpOnly: true, sameSite: "lax", path: "/" });
  return response;
}
