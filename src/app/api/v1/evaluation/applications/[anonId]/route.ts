import { NextResponse } from "next/server";
import { evaluatorDtos } from "@/lib/engine";

export async function GET(_request: Request, context: { params: Promise<{ anonId: string }> }) {
  const { anonId } = await context.params;
  const dto = evaluatorDtos().find(item => item.anonId === anonId);
  if (!dto) return NextResponse.json({ error: "Application not found" }, { status: 404 });
  return NextResponse.json({ dto, roleBoundary: "evaluator", identityFields: [] });
}
