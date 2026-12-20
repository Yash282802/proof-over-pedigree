"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  baselineAll,
  buildShortlist,
  computeBiasReport,
  defaultAudit,
  generateTaskFromJD,
  scoreAll,
  shortlistChangeRate,
  verifyChain,
} from "./engine";
import { GENESIS_HASH } from "./engine";
import { sha256Hex } from "./crypto";
import { message, type Lang, type MessageKey } from "./i18n";
import { CANDIDATES, EMPLOYER, JOB, RUBRIC, TASK } from "./seed";
import type {
  Application,
  ApplicationStatus,
  Assessment,
  AssessmentTask,
  AuditRecord,
  BaselineRow,
  ConsentPurpose,
  ConsentRecord,
  EmployerProfile,
  IdentityProfile,
  Job,
  NotificationItem,
  PortalRole,
  ReviewDecision,
  ReviewRecord,
  ResumeEvidence,
  Rubric,
  ScoredCandidate,
  ShortlistRow,
  SkillPassport,
  SubmissionVersion,
  UserAccount,
} from "./types";

export type { Lang, ReviewDecision };
export type PassportVisibilityField = "skills" | "scoreBand" | "assessmentDate";
export type PassportVisibilityValue = "public" | "employer" | "private";

const STORAGE_KEY = "pop_portal_v2";
const NEXT_STATUS: Record<ApplicationStatus, ApplicationStatus> = {
  Applied: "In review",
  "In review": "Under review",
  "Under review": "Scored",
  Scored: "Shortlisted",
  Shortlisted: "Shortlisted",
  Rejected: "Rejected",
};

const seedJobs: Job[] = [JOB];
const seedApplications: Application[] = [
  { id: "app/demo-1", jobId: JOB.id, name: "Asha Verma", email: "asha@example.com", anonId: "C-105", status: "In review", appliedAt: "09:42", consentReveal: true, resumeName: "asha-verma-resume.pdf" },
];
const seedProfile: IdentityProfile = {
  fullName: "Asha Verma",
  email: "asha@example.com",
  college: "Saraswati Institute of Technology",
  collegeTier: "unranked",
  marksPercentile: 62,
  city: "Pune",
  githubUsername: "ashaverma",
};
const seedResume: ResumeEvidence = {
  name: "asha-verma-resume.pdf",
  type: "application/pdf",
  size: 184320,
  excerpt: "JavaScript · Node.js · React · Idempotency · Webhooks",
  uploadedAt: "2026-01-05T09:41:00Z",
};
const seedConsents: ConsentRecord[] = [
  { purpose: "profile", granted: true, updatedAt: "2026-01-05T09:41:00Z" },
  { purpose: "reveal", granted: true, updatedAt: "2026-01-05T09:41:00Z" },
  { purpose: "passport_share", granted: true, updatedAt: "2026-01-05T09:41:00Z" },
  { purpose: "data_retention", granted: true, updatedAt: "2026-01-05T09:41:00Z" },
];
const seedAssessment: Assessment = {
  id: "assessment/afs-junior",
  jobId: JOB.id,
  taskId: TASK.id,
  rubricId: RUBRIC.id,
  publishedAt: "2026-01-05T09:05:00Z",
  frozen: true,
};

interface PersistedState {
  role: PortalRole;
  jobs: Job[];
  applications: Application[];
  users: UserAccount[];
  currentUserId: string | null;
  profiles: Record<string, IdentityProfile>;
  resume: ResumeEvidence | null;
  consents: ConsentRecord[];
  rubric: Rubric;
  generatedTask: AssessmentTask | null;
  assessment: Assessment;
  drafts: Record<string, string>;
  versions: SubmissionVersion[];
  interviewAnswers: Record<string, Record<string, string>>;
  reviewRecords: ReviewRecord[];
  decisions: Record<string, ReviewDecision | undefined>;
  scoresLocked: boolean;
  revealed: boolean;
  audit: AuditRecord[];
  employer: EmployerProfile;
  passports: SkillPassport[];
  notifications: NotificationItem[];
}

interface AppState extends PersistedState {
  lang: Lang;
  setLang: (l: Lang) => void;
  lowData: boolean;
  setLowData: (v: boolean) => void;
  online: boolean;
  setRole: (r: PortalRole) => void;
  t: (en: string, hi: string) => string;
  m: (key: MessageKey) => string;
  register: (email: string, password: string, role: PortalRole) => Promise<boolean>;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  currentUser: UserAccount | null;
  profile: IdentityProfile;
  updateProfile: (patch: Partial<IdentityProfile>) => void;
  uploadResume: (file: File) => Promise<void>;
  setConsent: (purpose: ConsentPurpose, granted: boolean) => void;
  createJob: (title: string, skills: string, location: string) => Job | undefined;
  applyToJob: (jobId: string, name: string, email: string) => void;
  advanceApplication: (id: string) => void;
  updateRubricWeight: (key: string, weight: number) => void;
  freezeRubric: () => void;
  generateTask: (jd: string) => AssessmentTask;
  publishAssessment: () => void;
  saveDraft: (id: string, content: string) => Promise<void>;
  submitWork: (id: string, content: string, explanation: string) => Promise<void>;
  answerInterview: (anonId: string, answers: Record<string, string>) => Promise<void>;
  decideFlag: (flagId: string, decision: ReviewDecision, comment: string, question?: string) => Promise<void>;
  lockScores: () => Promise<void>;
  reveal: () => Promise<void>;
  decide: (anonId: string, d: ReviewDecision) => void;
  appendAudit: (action: string, target: string, payload?: Record<string, unknown>) => Promise<void>;
  auditValid: boolean;
  scored: ScoredCandidate[];
  baseline: BaselineRow[];
  shortlist: ShortlistRow[];
  changeRate: { changed: number; total: number };
  bias: ReturnType<typeof computeBiasReport>;
  task: AssessmentTask;
  notify: (text: string) => void;
  loadPassports: () => Promise<void>;
  issuePassport: (skills: { name: string; band: string }[], visibility: Record<PassportVisibilityField, PassportVisibilityValue>) => Promise<SkillPassport | undefined>;
  revokePassport: (slug: string) => Promise<void>;
  verifyPassport: (slug: string) => Promise<{ valid: boolean; passport?: SkillPassport; reason?: string }>;
  verifyEmployer: () => Promise<void>;
  toggleUser: (id: string) => void;
}

const Ctx = createContext<AppState | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [lowData, setLowData] = useState(false);
  const [online, setOnline] = useState(true);
  const [role, setRoleState] = useState<PortalRole>("applicant");
  const [jobs, setJobs] = useState<Job[]>(seedJobs);
  const [applications, setApplications] = useState<Application[]>(seedApplications);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Record<string, IdentityProfile>>({ [seedProfile.email]: seedProfile });
  const [resume, setResume] = useState<ResumeEvidence | null>(seedResume);
  const [consents, setConsents] = useState<ConsentRecord[]>(seedConsents);
  const [rubric, setRubric] = useState<Rubric>(RUBRIC);
  const [generatedTask, setGeneratedTask] = useState<AssessmentTask | null>(null);
  const [assessment, setAssessment] = useState<Assessment>(seedAssessment);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [versions, setVersions] = useState<SubmissionVersion[]>([]);
  const [interviewAnswers, setInterviewAnswers] = useState<Record<string, Record<string, string>>>({});
  const [reviewRecords, setReviewRecords] = useState<ReviewRecord[]>([]);
  const [decisions, setDecisions] = useState<Record<string, ReviewDecision | undefined>>({});
  const [scoresLocked, setScoresLocked] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [audit, setAudit] = useState<AuditRecord[]>([]);
  const [auditValid, setAuditValid] = useState(true);
  const [employer, setEmployer] = useState<EmployerProfile>(EMPLOYER);
  const [passports, setPassports] = useState<SkillPassport[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const auditRef = useRef(audit);

  const scored = useMemo(() => scoreAll(), []);
  const baseline = useMemo(() => baselineAll(), []);
  const shortlist = useMemo(() => buildShortlist(scored, baseline, 2), [scored, baseline]);
  const changeRate = useMemo(() => shortlistChangeRate(shortlist), [shortlist]);
  const bias = useMemo(() => computeBiasReport(scored, shortlist, "blind"), [scored, shortlist]);
  const task = generatedTask ?? TASK;
  const currentUser = users.find(u => u.id === currentUserId) ?? null;
  const profile = (currentUser && profiles[currentUser.email]) || (currentUser ? { ...seedProfile, email: currentUser.email, fullName: currentUser.email.split("@")[0] } : seedProfile);

  useEffect(() => { auditRef.current = audit; }, [audit]);

  useEffect(() => {
    let cancelled = false;
    const hydrate = async () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("pop_portal_v1");
        if (raw) {
          const saved = JSON.parse(raw) as Partial<PersistedState>;
          if (saved.role) setRoleState(saved.role);
          if (Array.isArray(saved.jobs) && saved.jobs.length) setJobs(saved.jobs);
          if (Array.isArray(saved.applications)) setApplications(saved.applications);
          if (Array.isArray(saved.users)) setUsers(saved.users);
          if (saved.currentUserId) setCurrentUserId(saved.currentUserId);
          if (saved.profiles) setProfiles(saved.profiles);
          if (saved.resume !== undefined) setResume(saved.resume);
          if (Array.isArray(saved.consents)) setConsents(saved.consents);
          if (saved.rubric) setRubric(saved.rubric);
          if (saved.generatedTask) setGeneratedTask(saved.generatedTask);
          if (saved.assessment) setAssessment(saved.assessment);
          if (saved.drafts) setDrafts(saved.drafts);
          if (Array.isArray(saved.versions)) setVersions(saved.versions);
          if (saved.interviewAnswers) setInterviewAnswers(saved.interviewAnswers);
          if (Array.isArray(saved.reviewRecords)) setReviewRecords(saved.reviewRecords);
          if (saved.decisions) setDecisions(saved.decisions);
          if (typeof saved.scoresLocked === "boolean") setScoresLocked(saved.scoresLocked);
          if (typeof saved.revealed === "boolean") setRevealed(saved.revealed);
          if (Array.isArray(saved.audit) && saved.audit.length) setAudit(saved.audit);
          else if (!cancelled) setAudit(await defaultAudit());
          if (saved.employer) setEmployer(saved.employer);
          if (Array.isArray(saved.passports)) setPassports(saved.passports);
          if (Array.isArray(saved.notifications)) setNotifications(saved.notifications);
        } else if (!cancelled) {
          setAudit(await defaultAudit());
        }
      } catch {
        if (!cancelled) setAudit(await defaultAudit());
      }
      try {
        const response = await fetch("/api/v1/auth/session", { cache: "no-store" });
        if (response.ok) {
          const { account } = (await response.json()) as { account?: UserAccount };
          if (account && account.status === "active") {
            setUsers(prev => [...prev.filter(u => u.id !== account.id), account]);
            setCurrentUserId(account.id);
            setRoleState(account.role);
            setProfiles(prev => ({ ...prev, [account.email]: prev[account.email] ?? { ...seedProfile, email: account.email } }));
          }
        }
      } catch {}
      if (!cancelled) setHydrated(true);
    };
    void hydrate();
    const savedLang = localStorage.getItem("pop_lang");
    const langTimer = window.setTimeout(() => {
      if (savedLang === "hi" || savedLang === "en") setLangState(savedLang);
    }, 0);
    return () => { cancelled = true; window.clearTimeout(langTimer); };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const persisted: PersistedState = {
      role, jobs, applications, users, currentUserId, profiles, resume, consents, rubric, generatedTask,
      assessment, drafts, versions, interviewAnswers, reviewRecords, decisions, scoresLocked, revealed,
      audit, employer, passports, notifications,
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted)); } catch {}
  }, [hydrated, role, jobs, applications, users, currentUserId, profiles, resume, consents, rubric, generatedTask, assessment, drafts, versions, interviewAnswers, reviewRecords, decisions, scoresLocked, revealed, audit, employer, passports, notifications]);

  useEffect(() => {
    let cancelled = false;
    void verifyChain(audit).then(v => { if (!cancelled) setAuditValid(v); });
    return () => { cancelled = true; };
  }, [audit]);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem("pop_lang", lang);
  }, [lang]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const setLang = (l: Lang) => setLangState(l);
  const setRole = (r: PortalRole) => setRoleState(r);
  const t = useCallback((en: string, hi: string) => (lang === "hi" ? hi : en), [lang]);
  const m = useCallback((key: MessageKey) => message(lang, key), [lang]);

  const notify = useCallback((text: string) => {
    setNotifications(prev => [{ id: `note/${Date.now()}`, text, at: new Date().toISOString(), read: false }, ...prev].slice(0, 20));
  }, []);

  const appendAudit = useCallback(async (action: string, target: string, payload: Record<string, unknown> = {}) => {
    const prevHash = auditRef.current[auditRef.current.length - 1]?.hash ?? GENESIS_HASH;
    const at = new Date().toISOString();
    const material = `${prevHash}|${action}|${target}|${role}|${JSON.stringify(payload)}|${at}`;
    const hash = await sha256Hex(material);
    const record: AuditRecord = {
      seq: auditRef.current.length + 1,
      action,
      target,
      actor: role,
      payload: JSON.stringify(payload),
      at,
      prevHash,
      hash,
    };
    setAudit(prev => [...prev, record]);
  }, [role]);

  const register = async (email: string, password: string, r: PortalRole) => {
    const clean = email.trim().toLowerCase();
    if (!clean || !password) return false;
    try {
      const response = await fetch("/api/v1/auth/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: clean, password, role: r }) });
      if (!response.ok) return false;
      const { account } = (await response.json()) as { account: UserAccount };
      setUsers(prev => [...prev.filter(u => u.id !== account.id), account]);
      setProfiles(prev => ({ ...prev, [clean]: prev[clean] ?? { ...seedProfile, email: clean } }));
      setCurrentUserId(account.id);
      setRoleState(account.role);
      await appendAudit("ACCOUNT_REGISTERED", account.id, { role: r });
      return true;
    } catch {
      return false;
    }
  };

  const login = async (email: string, password: string) => {
    const clean = email.trim().toLowerCase();
    if (!clean || !password) return false;
    try {
      const response = await fetch("/api/v1/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: clean, password }) });
      if (!response.ok) return false;
      const { account } = (await response.json()) as { account: UserAccount };
      setUsers(prev => [...prev.filter(u => u.id !== account.id), account]);
      setCurrentUserId(account.id);
      setRoleState(account.role);
      await appendAudit("ACCOUNT_LOGIN", account.id, {});
      return true;
    } catch {
      return false;
    }
  };

  const logout = async () => {
    setCurrentUserId(null);
    await fetch("/api/v1/auth/session", { method: "DELETE" }).catch(() => undefined);
    await appendAudit("ACCOUNT_LOGOUT", currentUserId ?? "anonymous", {});
  };

  const updateProfile = (patch: Partial<IdentityProfile>) => {
    const email = profile.email;
    setProfiles(prev => ({ ...prev, [email]: { ...profile, ...patch } }));
    setConsents(prev => prev.map(c => c.purpose === "profile" ? { ...c, granted: true, updatedAt: new Date().toISOString() } : c));
    notify(m("profileSaved"));
  };

  const uploadResume = async (file: File) => {
    if (file.size > 2 * 1024 * 1024) return;
    let excerpt = "";
    try { excerpt = (await file.text()).slice(0, 240); } catch { excerpt = ""; }
    setResume({ name: file.name, type: file.type, size: file.size, excerpt, uploadedAt: new Date().toISOString() });
    await appendAudit("RESUME_UPLOADED", profile.email, { name: file.name, size: file.size });
  };

  const setConsent = (purpose: ConsentPurpose, granted: boolean) => {
    setConsents(prev => prev.map(c => c.purpose === purpose ? { ...c, granted, updatedAt: new Date().toISOString() } : c));
    void appendAudit("CONSENT_UPDATED", profile.email, { purpose, granted });
  };

  const createJob = (title: string, skills: string, location: string) => {
    if (!title.trim()) return undefined;
    const job: Job = {
      id: `job/${Date.now().toString(36)}`,
      title: title.trim(),
      skills: skills.split(",").map(s => s.trim()).filter(Boolean),
      location: location.trim() || "Remote",
      level: "Junior",
      postedAt: "Just now",
      employerId: employer.id,
      status: "draft",
    };
    setJobs(prev => [job, ...prev]);
    void appendAudit("JOB_CREATED", job.id, { skills: job.skills });
    return job;
  };

  const applyToJob = (jobId: string, name: string, email: string) => {
    const clean = email.trim().toLowerCase();
    if (!name.trim() || !clean) return;
    if (applications.some(a => a.jobId === jobId && a.email === clean)) return;
    const app: Application = {
      id: `app/${Date.now().toString(36)}`,
      jobId,
      name: name.trim(),
      email: clean,
      anonId: `C-${105 + applications.length}`,
      status: "Applied",
      appliedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      consentReveal: consents.find(c => c.purpose === "reveal")?.granted ?? false,
      resumeName: resume?.name,
    };
    setApplications(prev => [...prev, app]);
    void appendAudit("APPLICATION_RECEIVED", app.anonId, { jobId });
  };

  const advanceApplication = (id: string) => {
    const current = applications.find(a => a.id === id);
    if (!current || current.status === "Shortlisted" || current.status === "Rejected") return;
    const status = NEXT_STATUS[current.status];
    setApplications(prev => prev.map(a => a.id === id ? { ...a, status } : a));
    void appendAudit("APPLICATION_ADVANCED", current.anonId, { status });
  };

  const updateRubricWeight = (key: string, weight: number) => {
    setRubric(prev => ({ ...prev, frozenAt: undefined, sumCheck: false, criteria: prev.criteria.map(c => c.key === key ? { ...c, weight: Math.max(0, Math.min(100, weight)) } : c) }));
  };

  const freezeRubric = () => {
    const sum = rubric.criteria.reduce((s, c) => s + c.weight, 0);
    if (sum !== 100) return;
    setRubric(prev => ({ ...prev, frozenAt: new Date().toISOString(), sumCheck: true }));
    void appendAudit("RUBRIC_FROZEN", rubric.id, { weights: rubric.criteria.map(c => c.weight) });
  };

  const generateTask = (jd: string) => {
    const next = generateTaskFromJD(jd);
    setGeneratedTask(next);
    void appendAudit("TASK_GENERATED", next.id, { jdLength: jd.length });
    return next;
  };

  const publishAssessment = () => {
    const next: Assessment = {
      id: `assessment/${Date.now().toString(36)}`,
      jobId: jobs[0]?.id ?? JOB.id,
      taskId: task.id,
      rubricId: rubric.id,
      publishedAt: new Date().toISOString(),
      frozen: Boolean(rubric.frozenAt),
    };
    setAssessment(next);
    void appendAudit("ASSESSMENT_PUBLISHED", next.id, { taskId: task.id, rubricId: rubric.id });
  };

  const saveDraft = async (id: string, content: string) => {
    setDrafts(prev => ({ ...prev, [id]: content }));
    const contentHash = await sha256Hex(content);
    const version: SubmissionVersion = {
      id: `version/${Date.now().toString(36)}`,
      submissionId: id,
      seq: versions.filter(v => v.submissionId === id).length + 1,
      contentHash,
      byteSize: new TextEncoder().encode(content).length,
      savedAt: new Date().toISOString(),
      files: { "solution.js": content },
    };
    setVersions(prev => [...prev, version]);
  };

  const submitWork = async (id: string, content: string, explanation: string) => {
    await saveDraft(id, content);
    await appendAudit("SUBMISSION_SCORED", id, { evidenceHash: await sha256Hex(content + explanation), rubricVersion: `v${rubric.version}` });
    notify(m("decisionSaved"));
  };

  const answerInterview = async (anonId: string, answers: Record<string, string>) => {
    setInterviewAnswers(prev => ({ ...prev, [anonId]: { ...prev[anonId], ...answers } }));
    await appendAudit("INTERVIEW_COMPLETED", anonId, { questionIds: Object.keys(answers) });
  };

  const decide = (anonId: string, d: ReviewDecision) => {
    setDecisions(prev => ({ ...prev, [anonId]: d }));
    void appendAudit(`REVIEW_DECISION:${d.toUpperCase()}`, anonId, {});
  };

  const decideFlag = async (flagId: string, decision: ReviewDecision, comment: string, question?: string) => {
    if (decision !== "approve" && !comment.trim()) return;
    const candidate = CANDIDATES.find(c => c.flags.some(f => f.id === flagId));
    const anonId = candidate?.anonId ?? flagId;
    const record: ReviewRecord = { flagId, anonId, decision, comment: comment.trim(), question, decidedAt: new Date().toISOString(), reviewer: role };
    setReviewRecords(prev => [record, ...prev]);
    setDecisions(prev => ({ ...prev, [anonId]: decision === "request_info" ? "request_info" : decision }));
    await appendAudit(`FLAG_DECISION:${decision.toUpperCase()}`, anonId, { flagId, comment: comment.trim(), question });
    notify(m("decisionSaved"));
  };

  const lockScores = async () => {
    if (scoresLocked) return;
    setScoresLocked(true);
    await appendAudit("SCORES_LOCKED", assessment.id, { shortlist: shortlist.filter(r => r.shortlisted).map(r => r.anonId) });
  };

  const reveal = async () => {
    if (!scoresLocked || revealed) return;
    setRevealed(true);
    await appendAudit("IDENTITY_REVEALED_SHORTLIST", assessment.id, { anonIds: shortlist.filter(r => r.shortlisted).map(r => r.anonId) });
  };

  const loadPassports = async () => {
    try {
      const response = await fetch("/api/v1/passports", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json() as { passports: SkillPassport[] };
      setPassports(data.passports);
    } catch {}
  };

  const issuePassport = async (skills: { name: string; band: string }[], visibility: Record<PassportVisibilityField, PassportVisibilityValue>) => {
    if (!consents.find(c => c.purpose === "passport_share")?.granted) return undefined;
    try {
      const response = await fetch("/api/v1/passports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          subjectAnonId: scored[0]?.anonId ?? "C-101",
          skills,
          methodologyVersion: `rubric-v${rubric.version}`,
          verificationOutcome: "Verified work sample and interview",
          evidenceHash: await sha256Hex(JSON.stringify(scored.map(c => [c.anonId, c.total, c.hiddenPassRate]))),
          visibility,
          assessmentId: assessment.id,
        }),
      });
      if (!response.ok) return undefined;
      const passport = await response.json() as SkillPassport;
      setPassports(prev => [passport, ...prev]);
      await appendAudit("PASSPORT_ISSUED", passport.id, { visibility });
      return passport;
    } catch {
      return undefined;
    }
  };

  const revokePassport = async (slug: string) => {
    try {
      await fetch(`/api/v1/passports/${encodeURIComponent(slug)}/revoke`, { method: "POST" });
      setPassports(prev => prev.map(p => p.slug === slug ? { ...p, status: "revoked" } : p));
      await appendAudit("PASSPORT_REVOKED", slug, {});
    } catch {}
  };

  const verifyPassport = async (slug: string) => {
    try {
      const response = await fetch(`/api/v1/passports/${encodeURIComponent(slug)}`, { cache: "no-store" });
      return await response.json() as { valid: boolean; passport?: SkillPassport; reason?: string };
    } catch {
      return { valid: false, reason: "Verification service unavailable" };
    }
  };

  const verifyEmployer = async () => {
    setEmployer(prev => ({ ...prev, verified: true, verifiedAt: new Date().toISOString() }));
    await appendAudit("EMPLOYER_VERIFIED", employer.id, { companyName: employer.companyName });
    notify(m("verified"));
  };

  const toggleUser = (id: string) => {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, status: u.status === "active" ? "disabled" : "active" } : u));
    void appendAudit("USER_STATUS_CHANGED", id, {});
  };

  const value: AppState = {
    lang, setLang, lowData, setLowData, online, role, setRole, t, m,
    jobs, applications, users, currentUserId, currentUser, profile, profiles, resume, consents, rubric,
    generatedTask, assessment, drafts, versions, interviewAnswers, reviewRecords, decisions,
    scoresLocked, revealed, audit, auditValid, employer, passports, notifications,
    register, login, logout, updateProfile, uploadResume, setConsent, createJob, applyToJob,
    advanceApplication, updateRubricWeight, freezeRubric, generateTask: generateTask, publishAssessment,
    saveDraft, submitWork, answerInterview, decideFlag, lockScores, reveal, decide, appendAudit,
    scored, baseline, shortlist, changeRate, bias, task, notify,
    loadPassports, issuePassport, revokePassport, verifyPassport, verifyEmployer, toggleUser,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp outside provider");
  return v;
}
