import { NextResponse } from "next/server";
import { verifyPassport } from "@/lib/passport";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const result = await verifyPassport(decodeURIComponent(slug));
  return NextResponse.json(result, { status: result.valid ? 200 : 404 });
}
