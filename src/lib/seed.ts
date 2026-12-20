import type { AssessmentTask, Candidate, InterviewQ, Job, Rubric } from "./types";

export const RUBRIC: Rubric = {
  id: "rubric/webhook-v1",
  version: 1,
  frozenAt: "2026-01-05T09:00:00Z",
  sumCheck: true,
  criteria: [
    { key: "functional_correctness", label: "Functional correctness", weight: 30, method: "Hidden and public test pass rate with critical-case weighting" },
    { key: "problem_solving", label: "Problem solving", weight: 25, method: "Edge-case coverage, validation order, and idempotency design" },
    { key: "code_quality", label: "Code quality", weight: 15, method: "Type safety, naming, dead code, and maintainability" },
    { key: "technical_understanding", label: "Technical understanding", weight: 20, method: "Answers mapped to expected points from the submitted code" },
    { key: "project_evidence", label: "Project evidence", weight: 10, method: "Explanation consistency with implementation and observable artifacts" },
  ],
};

export const TASK: AssessmentTask = {
  id: "task/idempotent-webhook-queue",
  title: "Idempotent Webhook Queue",
  statement: `Implement enqueue(event) so duplicate idempotencyKey deliveries return the prior receipt without re-processing.
Handle malformed timestamps and empty payloads gracefully.`,
  statementHi: `enqueue(event) लागू करें ताकि duplicate idempotencyKey deliveries दोबारा प्रोसेस हुए बिना पिछली receipt लौटाएँ।
गलत timestamps और खाली payloads को संभालें।`,
  files: {
    "queue.js": `const seen = new Map();

export async function enqueue(event) {
  if (!event || typeof event.idempotencyKey !== "string" || event.idempotencyKey.trim() === "") {
    throw new Error("Missing key");
  }
  const ts = Date.parse(event.at);
  if (!Number.isFinite(ts)) throw new Error("Invalid timestamp");
  if (event.payload === null || event.payload === undefined) throw new Error("Empty payload");

  const existing = seen.get(event.idempotencyKey);
  if (existing) return { ...existing, status: "duplicate" };

  const receipt = { key: event.idempotencyKey, status: "accepted", at: Date.now() };
  seen.set(event.idempotencyKey, receipt);
  return receipt;
}
`,
    "queue.test.js": `import { enqueue } from "./queue";
test("rejects empty payload", async () => { await expect(enqueue({idempotencyKey:"k1", payload:null, at:"2026-01-01T00:00:00Z"} as any)).rejects.toThrow(); });
test("deduplicates retry key", async () => { const a = await enqueue({idempotencyKey:"k2", payload:{x:1}, at:"2026-01-01T00:00:00Z"}); const b = await enqueue({idempotencyKey:"k2", payload:{x:1}, at:"2026-01-01T00:00:00Z"}); expect(b.status).toBe("duplicate"); });
test("malformed ISO date", async () => { await expect(enqueue({idempotencyKey:"k3", payload:{}, at:"not-a-date"} as any)).rejects.toThrow(); });
`,
    "README.md": `# Idempotent Webhook Queue\nReturn prior receipt for duplicate idempotencyKey. Validate timestamp and payload.\n`,
  },
  publicTests: ["Rejects empty payload", "Deduplicates retry key", "Malformed ISO date"],
  hiddenTests: [
    "Rejects missing key",
    "Duplicate keeps original receipt",
    "Handles empty string key",
    "Accepts valid event",
    "Different keys both accepted",
    "Invalid payload type null",
    "Timestamp epoch boundary",
    "Large payload accepted",
    "Trims whitespace key",
  ],
  timeLimitMin: 45,
  rubricId: RUBRIC.id,
  type: "code",
};

const questionDefs = [
  { id: "q1", question: "Why did you use a Map?", targetRegion: "new Map|new Set|dedupe structure", expectedPoints: ["keyed lookup", "constant time", "prior receipt"] },
  { id: "q2", question: "What happens on an empty payload?", targetRegion: "payload === null|payload == null|Empty payload", expectedPoints: ["reject before storing", "invalid event not accepted"] },
  { id: "q3", question: "How would you handle expiry?", targetRegion: "seen|Date.now|timestamp", expectedPoints: ["TTL or timestamp", "check on read or sweep", "same key flow unchanged"] },
];

function questions(hits: boolean[], answers: string[]): InterviewQ[] {
  return questionDefs.map((q, i) => ({
    ...q,
    answer: answers[i] ?? "",
    hits: hits[i] ? q.expectedPoints : [],
    confidence: hits[i] ? "high" : "low",
  }));
}

export const CANDIDATES: Candidate[] = [
  {
    anonId: "C-101",
    name: "Asha Verma",
    college: "Saraswati Institute of Technology",
    collegeTier: "unranked",
    marksPercentile: 62,
    resumeSkills: ["javascript", "node", "react"],
    resumeKeywordScore: 55,
    submission: TASK.files["queue.js"],
    explanation:
      "I store receipts in a Map keyed by idempotencyKey. Before processing I validate key, timestamp, and payload. If the key exists I return the stored receipt with status duplicate so we never re-process.",
    tests: [
      { id: "T-01", name: "Rejects empty payload", visibility: "public", passed: true },
      { id: "T-02", name: "Deduplicates retry key", visibility: "public", passed: true },
      { id: "T-03", name: "Malformed ISO date", visibility: "public", passed: true },
      { id: "T-04", name: "Rejects missing key", visibility: "hidden", passed: true },
      { id: "T-05", name: "Duplicate keeps original receipt", visibility: "hidden", passed: true },
      { id: "T-06", name: "Handles empty string key", visibility: "hidden", passed: true },
      { id: "T-07", name: "Accepts valid event", visibility: "hidden", passed: true },
      { id: "T-08", name: "Different keys both accepted", visibility: "hidden", passed: true },
      { id: "T-09", name: "Invalid payload type null", visibility: "hidden", passed: true },
      { id: "T-10", name: "Timestamp epoch boundary", visibility: "hidden", passed: true },
      { id: "T-11", name: "Large payload accepted", visibility: "hidden", passed: true },
      { id: "T-12", name: "Trims whitespace key", visibility: "hidden", passed: true },
    ],
    interview: [
      { question: "Why did you use a Map?", answer: "O(1) lookup by idempotencyKey and it preserves insertion; easy to return the prior receipt.", hit: true },
      { question: "What happens on an empty payload?", answer: "I throw an error before storing, so invalid events are never marked accepted.", hit: true },
      { question: "How would you handle expiry?", answer: "Add a TTL check on read or a periodic sweep; the key check stays the same.", hit: true },
    ],
    interviewQuestions: questions(
      [true, true, true],
      [
        "O(1) lookup by idempotencyKey and it preserves insertion; easy to return the prior receipt.",
        "I throw an error before storing, so invalid events are never marked accepted.",
        "Add a TTL check on read or a periodic sweep; the key check stays the same.",
      ],
    ),
    flags: [],
    status: "Verified",
    submittedAt: "10:14",
  },
  {
    anonId: "C-102",
    name: "Rohan Mehta",
    college: "National Prestige College of Engineering",
    collegeTier: "well-known",
    marksPercentile: 94,
    resumeSkills: ["java", "python", "react", "node", "sql", "docker"],
    resumeKeywordScore: 85,
    submission: `export async function enqueue(event: any) {
  if (!event.idempotencyKey) throw new Error("Missing key");
  // TODO: handle duplicates
  return { key: event.idempotencyKey, status: "accepted", at: Date.now() };
}
`,
    explanation: "I check the key and return accepted. The queue will handle the rest.",
    tests: [
      { id: "T-01", name: "Rejects empty payload", visibility: "public", passed: false },
      { id: "T-02", name: "Deduplicates retry key", visibility: "public", passed: false },
      { id: "T-03", name: "Malformed ISO date", visibility: "public", passed: false },
      { id: "T-04", name: "Rejects missing key", visibility: "hidden", passed: true },
      { id: "T-05", name: "Duplicate keeps original receipt", visibility: "hidden", passed: false },
      { id: "T-06", name: "Handles empty string key", visibility: "hidden", passed: false },
      { id: "T-07", name: "Accepts valid event", visibility: "hidden", passed: true },
      { id: "T-08", name: "Different keys both accepted", visibility: "hidden", passed: true },
      { id: "T-09", name: "Invalid payload type null", visibility: "hidden", passed: false },
      { id: "T-10", name: "Timestamp epoch boundary", visibility: "hidden", passed: false },
      { id: "T-11", name: "Large payload accepted", visibility: "hidden", passed: true },
      { id: "T-12", name: "Trims whitespace key", visibility: "hidden", passed: false },
    ],
    interview: [
      { question: "Why did you use a Map?", answer: "I didn't use a Map.", hit: false },
      { question: "What happens on an empty payload?", answer: "It returns accepted.", hit: false },
      { question: "How would you handle expiry?", answer: "Maybe add a timeout.", hit: false },
    ],
    interviewQuestions: questions(
      [false, false, false],
      ["I didn't use a Map.", "It returns accepted.", "Maybe add a timeout."],
    ),
    flags: [],
    status: "Verified",
    submittedAt: "09:52",
  },
  {
    anonId: "C-103",
    name: "Priya Nair",
    college: "Metro City Engineering College",
    collegeTier: "average",
    marksPercentile: 70,
    resumeSkills: ["react", "node", "typescript", "sql"],
    resumeKeywordScore: 60,
    submission: `const seen = new Set<string>();
export async function enqueue(event: any) {
  if (!event?.idempotencyKey) throw new Error("Missing key");
  if (seen.has(event.idempotencyKey)) return { key: event.idempotencyKey, status: "duplicate", at: Date.now() };
  seen.add(event.idempotencyKey);
  return { key: event.idempotencyKey, status: "accepted", at: Date.now() };
}
`,
    explanation: "I use a Set to remember keys. If I've seen the key I return duplicate, else I add it and accept.",
    tests: [
      { id: "T-01", name: "Rejects empty payload", visibility: "public", passed: false },
      { id: "T-02", name: "Deduplicates retry key", visibility: "public", passed: true },
      { id: "T-03", name: "Malformed ISO date", visibility: "public", passed: false },
      { id: "T-04", name: "Rejects missing key", visibility: "hidden", passed: true },
      { id: "T-05", name: "Duplicate keeps original receipt", visibility: "hidden", passed: false },
      { id: "T-06", name: "Handles empty string key", visibility: "hidden", passed: true },
      { id: "T-07", name: "Accepts valid event", visibility: "hidden", passed: true },
      { id: "T-08", name: "Different keys both accepted", visibility: "hidden", passed: true },
      { id: "T-09", name: "Invalid payload type null", visibility: "hidden", passed: false },
      { id: "T-10", name: "Timestamp epoch boundary", visibility: "hidden", passed: false },
      { id: "T-11", name: "Large payload accepted", visibility: "hidden", passed: true },
      { id: "T-12", name: "Trims whitespace key", visibility: "hidden", passed: false },
    ],
    interview: [
      { question: "Why did you use a Map?", answer: "I used a Set because I only needed to know if the key exists.", hit: true },
      { question: "What happens on an empty payload?", answer: "I did not validate payload, so it would be accepted.", hit: true },
      { question: "How would you handle expiry?", answer: "Store timestamps in a Map instead of a Set and check age.", hit: true },
    ],
    interviewQuestions: questions(
      [true, true, true],
      [
        "I used a Set because I only needed to know if the key exists.",
        "I did not validate payload, so it would be accepted.",
        "Store timestamps in a Map instead of a Set and check age.",
      ],
    ),
    flags: [],
    status: "Scored",
    submittedAt: "09:52",
  },
  {
    anonId: "C-104",
    name: "Imran Shaikh",
    college: "Janata College of Engineering",
    collegeTier: "unranked",
    marksPercentile: 55,
    resumeSkills: ["c", "cpp", "javascript"],
    resumeKeywordScore: 50,
    submission: `const seen = new Map<string, any>();
export async function enqueue(event: any) {
  if (!event?.idempotencyKey || event.payload == null || isNaN(Date.parse(event.at))) throw new Error("bad");
  const prior = seen.get(event.idempotencyKey);
  if (prior) return { ...prior, status: "duplicate" };
  const r = { key: event.idempotencyKey, status: "accepted", at: Date.now() };
  seen.set(event.idempotencyKey, r);
  return r;
}
`,
    explanation: "It works by checking the array and looping through values to find duplicates.",
    tests: [
      { id: "T-01", name: "Rejects empty payload", visibility: "public", passed: true },
      { id: "T-02", name: "Deduplicates retry key", visibility: "public", passed: true },
      { id: "T-03", name: "Malformed ISO date", visibility: "public", passed: true },
      { id: "T-04", name: "Rejects missing key", visibility: "hidden", passed: true },
      { id: "T-05", name: "Duplicate keeps original receipt", visibility: "hidden", passed: true },
      { id: "T-06", name: "Handles empty string key", visibility: "hidden", passed: true },
      { id: "T-07", name: "Accepts valid event", visibility: "hidden", passed: true },
      { id: "T-08", name: "Different keys both accepted", visibility: "hidden", passed: true },
      { id: "T-09", name: "Invalid payload type null", visibility: "hidden", passed: true },
      { id: "T-10", name: "Timestamp epoch boundary", visibility: "hidden", passed: false },
      { id: "T-11", name: "Large payload accepted", visibility: "hidden", passed: true },
      { id: "T-12", name: "Trims whitespace key", visibility: "hidden", passed: false },
    ],
    interview: [
      { question: "Why did you use a Map?", answer: "I used an array and looped over it.", hit: false },
      { question: "What happens on an empty payload?", answer: "It returns null.", hit: false },
      { question: "How would you handle expiry?", answer: "Not sure.", hit: false },
    ],
    interviewQuestions: questions(
      [false, false, false],
      ["I used an array and looped over it.", "It returns null.", "Not sure."],
    ),
    flags: [
      {
        id: "flag/c104/test-divergence",
        signal: "TEST_DIVERGENCE",
        severity: "medium",
        reason: "All public tests pass but 2 of 9 hidden edge cases fail (22.2% divergence above the 20% threshold).",
        status: "open",
        evidenceRefs: ["submission.hash", "hidden.T-10", "hidden.T-12"],
      },
      {
        id: "flag/c104/explanation-mismatch",
        signal: "EXPLANATION_MISMATCH",
        severity: "high",
        reason: "Explanation claims an array and loop, but the submission uses Map.get(); interview answers repeat the contradiction.",
        status: "open",
        evidenceRefs: ["submission.hash", "interview.q1", "explanation"],
      },
    ],
    status: "Flagged",
    submittedAt: "09:18",
  },
];

export const JOB: Job = {
  id: "job/junior-fullstack",
  title: "Junior Full-Stack Developer",
  skills: ["TypeScript", "Node.js", "React", "REST"],
  location: "Remote · India",
  level: "Junior",
  postedAt: "09:00",
  employerId: "emp/demo",
  status: "published",
};

export const EMPLOYER = {
  id: "emp/demo",
  companyName: "Northstar Labs",
  verified: true,
  verifiedAt: "2026-01-04T10:00:00Z",
};
