import { CANDIDATES, JOB, RUBRIC } from "./seed";
import type {
  AuditRecord,
  BaselineRow,
  BiasReport,
  Candidate,
  CriterionScore,
  InterviewQ,
  ScoredCandidate,
  ShortlistRow,
} from "./types";
import { sha256Hex } from "./crypto";

export const GENESIS_HASH = "sha256:0000000000000000000000000000000000000000000000000000000000000000";
export const TIER_SCORE: Record<Candidate["collegeTier"], number> = { "well-known": 95, average: 65, unranked: 30 };

function clamp(n: number, min = 0, max = 100) { return Math.max(min, Math.min(max, n)); }
function round1(n: number) { return Math.round(n * 10) / 10; }
function has(c: Candidate, re: RegExp) { return re.test(c.submission); }
function shortQuote(text: string, limit = 96) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > limit ? `${clean.slice(0, limit - 1)}…` : clean;
}

function scoreCandidate(c: Candidate): ScoredCandidate {
  const publicTests = c.tests.filter(t => t.visibility === "public");
  const hiddenTests = c.tests.filter(t => t.visibility === "hidden");
  const hiddenPassed = hiddenTests.filter(t => t.passed).length;
  const publicPassed = publicTests.filter(t => t.passed).length;
  const allPassed = c.tests.filter(t => t.passed).length;
  const hiddenPassRate = hiddenTests.length ? (hiddenPassed / hiddenTests.length) * 100 : 0;
  const publicPassRate = publicTests.length ? (publicPassed / publicTests.length) * 100 : 0;

  const functional = clamp(publicPassRate * 0.35 + hiddenPassRate * 0.65);

  let ps = 40;
  if (has(c, /new Map/)) ps += 20;
  if (has(c, /seen\.get\(|seen\.has\(|existing/)) ps += 15;
  if (has(c, /Date\.parse|isFinite\(ts\)/)) ps += 10;
  if (has(c, /payload === null|payload == null/)) ps += 10;
  if (has(c, /TODO/)) ps -= 25;
  ps = clamp(ps * 0.4 + hiddenPassRate * 0.6);

  let cq = 55;
  if (has(c, /type\s+WebhookEvent|type\s+Receipt|interface\s+\w+/)) cq += 15;
  if (has(c, /typeof .*=== "string"/)) cq += 10;
  if (has(c, /trim\(\)/)) cq += 10;
  if (has(c, /any/)) cq -= 10;
  if (has(c, /TODO/)) cq -= 15;
  if (c.submission.split("\n").length < 10) cq -= 10;
  cq = clamp(cq);

  const hits = c.interview.filter(q => q.hit).length;
  const mapConsistency = has(c, /new Map/) === /map/i.test(c.explanation);
  const setConsistency = has(c, /new Set/) ? /set/i.test(c.explanation) : true;
  const consist = mapConsistency && setConsistency;
  const tu = clamp((hits / Math.max(1, c.interview.length)) * 80 + (consist ? 20 : 0));

  let pe = 50;
  if (c.explanation.length > 60) pe += 25;
  if (/duplicate/i.test(c.explanation)) pe += 20;
  const structure = c.submission.match(/new\s+(Map|Set)/)?.[1];
  if (structure && new RegExp(structure, "i").test(c.explanation)) pe += 5;
  pe = clamp(pe);

  const criteria: CriterionScore[] = [
    {
      key: "functional_correctness",
      label: "Functional correctness",
      weight: 30,
      score: round1(functional),
      confidence: "high",
      scoredBy: "tests",
      evidence: `${allPassed}/${c.tests.length} tests passed; hidden ${hiddenPassed}/${hiddenTests.length}. Failing: ${c.tests.filter(t => !t.passed).map(t => t.id).join(", ") || "none"}.`,
      evidenceRefs: c.tests.filter(t => !t.passed).map(t => `test.${t.id}`),
      quote: shortQuote(c.submission),
      reasoning: "Weighted pass rate with hidden cases weighted above public cases.",
      rubricVersion: `v${RUBRIC.version}`,
    },
    {
      key: "problem_solving",
      label: "Problem solving & edge cases",
      weight: 25,
      score: round1(ps),
      confidence: "high",
      scoredBy: "tests+static",
      evidence: `Duplicate handling: ${has(c, /duplicate|seen\.get|seen\.has/)}; timestamp validation: ${has(c, /Date\.parse|isFinite/)}; payload validation: ${has(c, /payload === null|payload == null/)}.`,
      evidenceRefs: ["submission.hash", ...c.tests.filter(t => t.visibility === "hidden").map(t => `hidden.${t.id}`)],
      quote: shortQuote(c.submission.split("\n").find(l => /Date\.parse|payload/.test(l)) ?? c.submission),
      reasoning: "Credit for validated edge cases anchored to observed hidden-test outcomes.",
      rubricVersion: `v${RUBRIC.version}`,
    },
    {
      key: "code_quality",
      label: "Code quality & structure",
      weight: 15,
      score: round1(cq),
      confidence: "medium",
      scoredBy: "static",
      evidence: `Explicit types: ${has(c, /type\s+|interface\s+/)}; explicit validation: ${has(c, /typeof/)}; no TODO debt: ${!has(c, /TODO/)}.`,
      evidenceRefs: ["submission.hash"],
      quote: shortQuote(c.submission.split("\n").find(l => /any|TODO|typeof/.test(l)) ?? c.submission),
      reasoning: "Static checks for typing, validation clarity, and unfinished work.",
      rubricVersion: `v${RUBRIC.version}`,
    },
    {
      key: "technical_understanding",
      label: "Technical understanding",
      weight: 20,
      score: round1(tu),
      confidence: consist && hits > 0 ? "high" : hits === 0 ? "low" : "medium",
      scoredBy: "interview",
      evidence: `Interview hits ${hits}/${c.interview.length}. Explanation consistent with code: ${consist}.`,
      evidenceRefs: c.interview.map((_, i) => `interview.q${i + 1}`),
      quote: shortQuote(c.explanation),
      reasoning: "Scores answers against expected points derived from the candidate's own submitted code.",
      rubricVersion: `v${RUBRIC.version}`,
    },
    {
      key: "project_evidence",
      label: "Project evidence",
      weight: 10,
      score: round1(pe),
      confidence: "medium",
      scoredBy: "rubric",
      evidence: `Explanation ${c.explanation.length} chars; names implementation structure: ${Boolean(structure && new RegExp(structure, "i").test(c.explanation))}.`,
      evidenceRefs: ["explanation", "submission.hash"],
      quote: shortQuote(c.explanation),
      reasoning: "Measures clarity and artifact specificity. Authenticity flags are reported separately and do not change this score.",
      rubricVersion: `v${RUBRIC.version}`,
    },
  ];

  const total = round1(criteria.reduce((sum, k) => sum + (k.score * k.weight) / 100, 0));
  return { ...c, criteria, total, hiddenPassRate: round1(hiddenPassRate) };
}

export function scoreAll(): ScoredCandidate[] {
  return CANDIDATES.map(scoreCandidate);
}

export function baselineAll(): BaselineRow[] {
  return CANDIDATES.map(c => {
    const collegeTier = TIER_SCORE[c.collegeTier];
    const marks = clamp(c.marksPercentile);
    const keywords = clamp(c.resumeKeywordScore);
    const score = round1(0.5 * collegeTier + 0.3 * marks + 0.2 * keywords);
    return { anonId: c.anonId, score, components: { collegeTier, marks, keywords: round1(keywords) } };
  });
}

export function buildShortlist(scored: ScoredCandidate[], baseline: BaselineRow[], k = 2): ShortlistRow[] {
  const blindSorted = [...scored].sort((a, b) => b.total - a.total || b.hiddenPassRate - a.hiddenPassRate);
  const baseSorted = [...baseline].sort((a, b) => b.score - a.score);
  const baseRank = new Map(baseSorted.map((r, i) => [r.anonId, i + 1]));
  return blindSorted.map((c, i) => {
    const br = baseRank.get(c.anonId) ?? i + 1;
    const rank = i + 1;
    const flagged = c.flags.length > 0;
    return {
      anonId: c.anonId,
      rank,
      total: c.total,
      shortlisted: rank <= k,
      baselineRank: br,
      delta: br - rank,
      reason: `Functional ${criteriaScore(c, "functional_correctness")}; hidden pass ${c.hiddenPassRate}%; evidence ${criteriaScore(c, "project_evidence")}.`,
      excluded: br > k && rank <= k,
      underReview: flagged,
    };
  });
}

function criteriaScore(c: ScoredCandidate, key: CriterionScore["key"]) {
  return c.criteria.find(k => k.key === key)?.score ?? 0;
}

export function shortlistChangeRate(shortlist: ShortlistRow[]) {
  const changed = shortlist.filter(r => r.shortlisted !== (r.baselineRank <= 2)).length;
  return { changed, total: shortlist.length };
}

export function computeBiasReport(scored: ScoredCandidate[], shortlist: ShortlistRow[], method: "blind" | "baseline"): BiasReport {
  const selected = new Set(shortlist.filter(r => r.shortlisted).map(r => r.anonId));
  const tiers = ["well-known", "average", "unranked"] as const;
  const selectionRate: Record<string, number> = {};
  const scoreByTier: Record<string, number> = {};
  const criterionByTier: Record<string, Record<string, number>> = {};
  for (const tier of tiers) {
    const group = scored.filter(c => c.collegeTier === tier);
    selectionRate[tier] = group.length ? round1((group.filter(c => selected.has(c.anonId)).length / group.length) * 100) : 0;
    scoreByTier[tier] = group.length ? round1(group.reduce((s, c) => s + c.total, 0) / group.length) : 0;
    criterionByTier[tier] = {};
    for (const criterion of group[0]?.criteria ?? []) {
      criterionByTier[tier][criterion.key] = round1(group.reduce((s, c) => s + criteriaScore(c, criterion.key), 0) / group.length);
    }
  }
  const rates = Object.values(selectionRate).filter(v => Number.isFinite(v));
  const max = Math.max(...rates, 1);
  const min = Math.min(...rates, max);
  return { method, selectionRate, adverseImpactRatio: round1(min / max), scoreByTier, criterionByTier };
}

export function maskFreeText(text: string, candidate?: Candidate) {
  let output = text;
  const findings: string[] = [];
  const patterns: [RegExp, string][] = [
    [/[\w.+-]+@[\w-]+\.[\w.]+/g, "[EMAIL]"],
    [/https?:\/\/\S+/g, "[URL]"],
    [/\b\d{10}\b/g, "[PHONE]"],
  ];
  for (const [re, replacement] of patterns) {
    if (re.test(output)) findings.push(replacement);
    output = output.replace(re, replacement);
  }
  if (candidate) {
    for (const value of [candidate.name, candidate.college]) {
      if (value && output.includes(value)) {
        output = output.split(value).join("[IDENTITY]");
        findings.push("[IDENTITY]");
      }
    }
  }
  return { text: output, findings: [...new Set(findings)] };
}

export function evaluatorDtos() {
  return scoreAll().map(c => {
    const explanation = maskFreeText(c.explanation, c);
    return {
      anonId: c.anonId,
      status: c.status,
      submission: c.submission,
      explanation: explanation.text,
      tests: c.tests,
      criteria: c.criteria,
      total: c.total,
      hiddenPassRate: c.hiddenPassRate,
      interview: c.interviewQuestions.map(q => ({ id: q.id, question: q.question, answer: maskFreeText(q.answer ?? "", c).text })),
      flags: c.flags.map(f => ({ id: f.id, signal: f.signal, severity: f.severity, reason: maskFreeText(f.reason, c).text, status: f.status })),
      maskedFields: explanation.findings,
    };
  });
}

const pointHints: Record<string, RegExp> = {
  "keyed lookup": /key|map|set|idempotency/i,
  "constant time": /o\(1\)|constant|lookup/i,
  "prior receipt": /receipt|duplicate|stored/i,
  "reject before storing": /throw|reject|before|invalid/i,
  "invalid event not accepted": /never|not accepted|error/i,
  "TTL or timestamp": /ttl|expiry|age|timestamp/i,
  "check on read or sweep": /read|sweep|periodic|check/i,
  "same key flow unchanged": /same|unchanged|key/i,
};

export function scoreAnswers(questions: InterviewQ[], answers: Record<string, string>) {
  return questions.map(q => {
    const answer = answers[q.id] ?? "";
    const hits = q.expectedPoints.filter(point => pointHints[point]?.test(answer));
    return { ...q, answer, hits, confidence: hits.length === q.expectedPoints.length ? "high" as const : hits.length > 0 ? "medium" as const : "low" as const };
  });
}

export function generateQuestionsFromCode(code: string): InterviewQ[] {
  const fn = code.match(/(?:export\s+)?(?:async\s+)?function\s+(\w+)/)?.[1] ?? "enqueue";
  const usesMap = /new Map/.test(code);
  const usesSet = /new Set/.test(code);
  return [
    {
      id: "q1",
      question: `Why did you choose ${usesMap ? "a Map" : usesSet ? "a Set" : "your data structure"} in ${fn}()?`,
      targetRegion: "new Map|new Set|dedupe structure",
      expectedPoints: ["keyed lookup", "constant time", "prior receipt"],
    },
    {
      id: "q2",
      question: "What happens when the payload is empty or malformed?",
      targetRegion: "payload === null|payload == null|Date.parse",
      expectedPoints: ["reject before storing", "invalid event not accepted"],
    },
    {
      id: "q3",
      question: "How would you add expiry without changing the public API?",
      targetRegion: "Date.now|timestamp|seen",
      expectedPoints: ["TTL or timestamp", "check on read or sweep", "same key flow unchanged"],
    },
  ];
}

export function generateTaskFromJD(jd: string): {
  id: string;
  title: string;
  statement: string;
  statementHi: string;
  files: Record<string, string>;
  publicTests: string[];
  hiddenTests: string[];
  timeLimitMin: number;
  rubricId: string;
  type: "code";
} {
  const title = jd.split(/[\n,]/)[0].trim().slice(0, 56) || "Role-specific work sample";
  const stack = jd.toLowerCase().includes("react") ? "TypeScript and React" : jd.toLowerCase().includes("node") ? "Node.js" : "JavaScript";
  const id = `task/${Date.now().toString(36)}`;
  return {
    id,
    title,
    statement: `Build a small ${stack} function that validates input, removes duplicates by a stable key, and returns a receipt. Document one edge case you handled.`,
    statementHi: `${stack} के साथ एक छोटा फ़ंक्शन बनाएँ जो इनपुट मान्य करे, स्थिर कुंजी से डुप्लिकेट हटाए और receipt लौटाए। एक edge case समझाएँ।`,
    files: {
      "solution.js": `export async function processEvent(event) {\n  if (!event || !event.key) throw new Error("Missing key");\n  return { key: event.key, status: "accepted" };\n}\n`,
      "solution.test.js": `test("rejects missing key", async () => { await expect(processEvent({})).rejects.toThrow(); });\n`,
      "README.md": `# ${title}\nValidate input, deduplicate by key, and explain one edge case.\n`,
    },
    publicTests: ["Rejects missing key", "Returns accepted receipt"],
    hiddenTests: ["Duplicate key returns prior receipt", "Empty payload rejected", "Malformed timestamp rejected", "Whitespace key trimmed", "Large payload accepted"],
    timeLimitMin: 45,
    rubricId: RUBRIC.id,
    type: "code",
  };
}

export async function buildAudit(actions: { action: string; target: string; actor: string; payload: string; at: string }[]): Promise<AuditRecord[]> {
  let prev = GENESIS_HASH;
  const records: AuditRecord[] = [];
  for (const [i, a] of actions.entries()) {
    const material = `${prev}|${a.action}|${a.target}|${a.actor}|${a.payload}|${a.at}`;
    const hash = await sha256Hex(material);
    records.push({ seq: i + 1, action: a.action, target: a.target, actor: a.actor, payload: a.payload, at: a.at, prevHash: prev, hash });
    prev = hash;
  }
  return records;
}

export async function defaultAudit(): Promise<AuditRecord[]> {
  return buildAudit([
    { action: "RUBRIC_FROZEN", target: RUBRIC.id, actor: "admin", payload: JSON.stringify({ weights: RUBRIC.criteria.map(c => c.weight) }), at: "2026-01-05T09:00:00Z" },
    { action: "ASSESSMENT_PUBLISHED", target: "assessment/afs-junior", actor: "employer", payload: JSON.stringify({ taskId: "task/idempotent-webhook-queue" }), at: "2026-01-05T09:05:00Z" },
    { action: "SUBMISSION_SCORED", target: "C-101", actor: "evaluator", payload: JSON.stringify({ rubricVersion: "v1" }), at: "2026-01-05T10:16:02Z" },
    { action: "SUBMISSION_SCORED", target: "C-102", actor: "evaluator", payload: JSON.stringify({ rubricVersion: "v1" }), at: "2026-01-05T09:55:10Z" },
    { action: "FLAG_RAISED:TEST_DIVERGENCE", target: "C-104", actor: "system", payload: JSON.stringify({ signal: "TEST_DIVERGENCE", value: 22.2 }), at: "2026-01-05T09:22:43Z" },
    { action: "FLAG_RAISED:EXPLANATION_MISMATCH", target: "C-104", actor: "system", payload: JSON.stringify({ signal: "EXPLANATION_MISMATCH", quote: "array and looping" }), at: "2026-01-05T09:22:44Z" },
    { action: "REVIEW_DECISION:REQUEST_INFO", target: "C-104", actor: "reviewer", payload: JSON.stringify({ reason: "Please explain the Map usage in your own words." }), at: "2026-01-05T09:40:12Z" },
    { action: "SCORES_LOCKED", target: JOB.id, actor: "employer", payload: JSON.stringify({ shortlist: ["C-101", "C-103"] }), at: "2026-01-05T10:30:00Z" },
  ]);
}

export async function verifyChain(log: AuditRecord[]): Promise<boolean> {
  let prev = GENESIS_HASH;
  for (const r of log) {
    const material = `${prev}|${r.action}|${r.target}|${r.actor}|${r.payload}|${r.at}`;
    const expected = await sha256Hex(material);
    if (r.prevHash !== prev || r.hash !== expected) return false;
    prev = r.hash;
  }
  return true;
}
