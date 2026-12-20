export type PortalRole = "applicant" | "company" | "evaluator" | "reviewer" | "admin";
export type ReviewDecision = "approve" | "reject" | "request_info" | "escalate";
export type ApplicationStatus = "Applied" | "In review" | "Under review" | "Scored" | "Shortlisted" | "Rejected";

export interface Job {
  id: string;
  title: string;
  skills: string[];
  location: string;
  level: string;
  postedAt: string;
  employerId: string;
  status: "draft" | "published";
}

export interface Application {
  id: string;
  jobId: string;
  name: string;
  email: string;
  anonId: string;
  status: ApplicationStatus;
  appliedAt: string;
  consentReveal: boolean;
  resumeName?: string;
}

export type CriterionKey =
  | "functional_correctness"
  | "problem_solving"
  | "code_quality"
  | "technical_understanding"
  | "project_evidence";

export interface CriterionScore {
  key: CriterionKey;
  label: string;
  weight: number;
  score: number;
  confidence: "high" | "medium" | "low";
  scoredBy: string;
  evidence: string;
  evidenceRefs: string[];
  quote?: string;
  reasoning: string;
  rubricVersion: string;
}

export interface TestResult {
  id: string;
  name: string;
  visibility: "public" | "hidden";
  passed: boolean;
  durationMs?: number;
  output?: string;
}

export interface VerificationFlag {
  id: string;
  signal: "TEST_DIVERGENCE" | "HIGH_SIMILARITY" | "PASTE_PATTERN" | "EVIDENCE_MISMATCH" | "EXPLANATION_MISMATCH" | "VERIFICATION_INCOMPLETE";
  severity: "low" | "medium" | "high";
  reason: string;
  status: "open" | "approved" | "rejected" | "needs_info" | "escalated";
  evidenceRefs: string[];
}

export interface InterviewQ {
  id: string;
  question: string;
  targetRegion: string;
  expectedPoints: string[];
  answer?: string;
  hits?: string[];
  confidence?: "high" | "medium" | "low";
}

export interface Candidate {
  anonId: string;
  name: string;
  college: string;
  collegeTier: "unranked" | "average" | "well-known";
  marksPercentile: number;
  resumeSkills: string[];
  resumeKeywordScore: number;
  submission: string;
  explanation: string;
  tests: TestResult[];
  interview: { question: string; answer: string; hit: boolean }[];
  interviewQuestions: InterviewQ[];
  flags: VerificationFlag[];
  status: "Verified" | "Scored" | "Flagged";
  submittedAt: string;
}

export interface ScoredCandidate extends Candidate {
  criteria: CriterionScore[];
  total: number;
  hiddenPassRate: number;
}

export interface BaselineRow {
  anonId: string;
  score: number;
  components: { collegeTier: number; marks: number; keywords: number };
}

export interface ShortlistRow {
  anonId: string;
  rank: number;
  total: number;
  shortlisted: boolean;
  baselineRank: number;
  delta: number;
  reason: string;
  excluded?: boolean;
  underReview?: boolean;
}

export interface AuditRecord {
  seq: number;
  action: string;
  target: string;
  actor: string;
  payload: string;
  at: string;
  prevHash: string;
  hash: string;
}

export interface IdentityProfile {
  fullName: string;
  email: string;
  college: string;
  collegeTier: "unranked" | "average" | "well-known";
  marksPercentile: number;
  city: string;
  githubUsername: string;
}

export interface ResumeEvidence {
  name: string;
  type: string;
  size: number;
  excerpt: string;
  uploadedAt: string;
}

export type ConsentPurpose = "profile" | "reveal" | "passport_share" | "data_retention";

export interface ConsentRecord {
  purpose: ConsentPurpose;
  granted: boolean;
  updatedAt: string;
}

export interface RubricCriterion {
  key: CriterionKey;
  label: string;
  weight: number;
  method: string;
}

export interface Rubric {
  id: string;
  version: number;
  criteria: RubricCriterion[];
  frozenAt?: string;
  sumCheck: boolean;
}

export interface AssessmentTask {
  id: string;
  title: string;
  statement: string;
  statementHi: string;
  files: Record<string, string>;
  publicTests: string[];
  hiddenTests: string[];
  timeLimitMin: number;
  rubricId: string;
  type: "code" | "explain";
}

export interface Assessment {
  id: string;
  jobId: string;
  taskId: string;
  rubricId: string;
  publishedAt: string;
  frozen: boolean;
}

export interface SubmissionVersion {
  id: string;
  submissionId: string;
  seq: number;
  contentHash: string;
  byteSize: number;
  savedAt: string;
  files: Record<string, string>;
}

export interface ReviewRecord {
  flagId: string;
  anonId: string;
  decision: "approve" | "reject" | "request_info" | "escalate";
  comment: string;
  question?: string;
  decidedAt: string;
  reviewer: string;
}

export type PassportVisibility = "public" | "employer" | "private";

export interface SkillPassport {
  id: string;
  slug: string;
  subjectAnonId: string;
  skills: { name: string; band: string }[];
  methodologyVersion: string;
  verificationOutcome: string;
  evidenceHash: string;
  signature: string;
  status: "active" | "revoked";
  visibility: Record<"skills" | "scoreBand" | "assessmentDate", PassportVisibility>;
  issuedAt: string;
  assessmentId: string;
}

export interface BiasReport {
  method: "blind" | "baseline";
  selectionRate: Record<string, number>;
  adverseImpactRatio: number;
  scoreByTier: Record<string, number>;
  criterionByTier: Record<string, Record<string, number>>;
}

export interface UserAccount {
  id: string;
  email: string;
  role: PortalRole;
  status: "active" | "disabled";
  createdAt: string;
}

export interface EmployerProfile {
  id: string;
  companyName: string;
  verified: boolean;
  verifiedAt?: string;
}

export interface NotificationItem {
  id: string;
  text: string;
  at: string;
  read: boolean;
}
