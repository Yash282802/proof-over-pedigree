import { NextResponse } from "next/server";
import { issuePassport, listPassports } from "@/lib/passport";
import type { PassportVisibility } from "@/lib/types";

export async function GET() {
  return NextResponse.json({ passports: listPassports() });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const { subjectAnonId, skills, methodologyVersion, verificationOutcome, evidenceHash, visibility, assessmentId } = body;
  if (typeof subjectAnonId !== "string" || !Array.isArray(skills) || typeof evidenceHash !== "string") {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  const passport = await issuePassport({
    subjectAnonId,
    skills: skills as { name: string; band: string }[],
    methodologyVersion: String(methodologyVersion ?? "rubric-v1"),
    verificationOutcome: String(verificationOutcome ?? "Verified work sample"),
    evidenceHash,
    visibility: (visibility ?? {}) as Record<"skills" | "scoreBand" | "assessmentDate", PassportVisibility>,
    assessmentId: String(assessmentId ?? "assessment/unknown"),
  });
  return NextResponse.json(passport, { status: 201 });
}
