import { NextResponse } from "next/server";
import { revokePassport } from "@/lib/passport";

export async function POST(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const passport = revokePassport(decodeURIComponent(slug));
  if (!passport) return NextResponse.json({ error: "Passport not found" }, { status: 404 });
  return NextResponse.json(passport);
}
