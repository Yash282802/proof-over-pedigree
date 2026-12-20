import { NextResponse } from "next/server";
import { evaluatorDtos } from "@/lib/engine";

export async function GET() {
  return NextResponse.json({ dtos: evaluatorDtos(), roleBoundary: "evaluator", identityFields: [] });
}
