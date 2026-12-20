import { base64UrlDecode, base64UrlEncode, hmacSha256Hex, stableStringify } from "./crypto";
import type { PassportVisibility, SkillPassport } from "./types";

type PassportInput = {
  subjectAnonId: string;
  skills: { name: string; band: string }[];
  methodologyVersion: string;
  verificationOutcome: string;
  evidenceHash: string;
  visibility: Record<"skills" | "scoreBand" | "assessmentDate", PassportVisibility>;
  assessmentId: string;
};

type GlobalWithStore = typeof globalThis & { __popPassports?: Map<string, SkillPassport> };

function store() {
  const g = globalThis as GlobalWithStore;
  if (!g.__popPassports) g.__popPassports = new Map();
  return g.__popPassports;
}

function signingKey() {
  return process.env.PASSPORT_SIGNING_KEY ?? "dev-only-signing-key-change-in-production";
}

async function sign(base: Record<string, unknown>) {
  return hmacSha256Hex(signingKey(), stableStringify(base));
}

export async function issuePassport(input: PassportInput): Promise<SkillPassport> {
  const id = `passport/${Date.now().toString(36)}`;
  const base = {
    id,
    subjectAnonId: input.subjectAnonId,
    skills: input.skills,
    methodologyVersion: input.methodologyVersion,
    verificationOutcome: input.verificationOutcome,
    evidenceHash: input.evidenceHash,
    visibility: input.visibility,
    issuedAt: new Date().toISOString(),
    assessmentId: input.assessmentId,
  };
  const signature = await sign(base);
  const passport: SkillPassport = { ...base, signature, slug: "", status: "active" };
  passport.slug = base64UrlEncode(stableStringify({ ...base, signature }));
  store().set(passport.slug, passport);
  return passport;
}

export async function verifyPassport(slug: string): Promise<{ valid: boolean; passport?: SkillPassport; reason?: string }> {
  let decoded: SkillPassport;
  try {
    decoded = JSON.parse(base64UrlDecode(slug)) as SkillPassport;
  } catch {
    return { valid: false, reason: "Malformed passport code" };
  }
  const base = {
    id: decoded.id,
    subjectAnonId: decoded.subjectAnonId,
    skills: decoded.skills,
    methodologyVersion: decoded.methodologyVersion,
    verificationOutcome: decoded.verificationOutcome,
    evidenceHash: decoded.evidenceHash,
    visibility: decoded.visibility,
    issuedAt: decoded.issuedAt,
    assessmentId: decoded.assessmentId,
  };
  const expected = await sign(base);
  if (expected !== decoded.signature) return { valid: false, reason: "Signature mismatch" };
  const current = store().get(slug);
  if (!current) return { valid: false, reason: "Passport not found in registry" };
  if (current.status === "revoked") return { valid: false, passport: current, reason: "Passport revoked" };
  return { valid: true, passport: current };
}

export function revokePassport(slug: string): SkillPassport | undefined {
  const passport = store().get(slug);
  if (!passport) return undefined;
  passport.status = "revoked";
  return passport;
}

export function listPassports(): SkillPassport[] {
  return [...store().values()];
}
