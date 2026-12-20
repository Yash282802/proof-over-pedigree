"use client";
import { useMemo, useState } from "react";
import { Shell } from "@/components/Shell";
import { useApp, type ReviewDecision } from "@/lib/store";
import { AlertTriangle, CheckCircle2, XCircle, MessageCircleQuestion, ArrowUpCircle, History } from "lucide-react";

const actions: { id: ReviewDecision; key: "approve" | "reject" | "requestInfo" | "escalate"; icon: typeof CheckCircle2; cls: string }[] = [
  { id: "approve", key: "approve", icon: CheckCircle2, cls: "text-[#1a8a5c] border-[#bfe3d1] bg-[#f2fbf7]" },
  { id: "request_info", key: "requestInfo", icon: MessageCircleQuestion, cls: "text-[#a86a00] border-[#f0ddb0] bg-[#fffaf0]" },
  { id: "escalate", key: "escalate", icon: ArrowUpCircle, cls: "text-[#3b5ccc] border-[#d5defa] bg-[#f5f7ff]" },
  { id: "reject", key: "reject", icon: XCircle, cls: "text-[#d14a3a] border-[#f2d0cc] bg-[#fff6f5]" },
];

export default function ReviewPage() {
  const { t, m, scored, reviewRecords, decisions, decide, decideFlag, audit } = useApp();
  const flagged = useMemo(() => scored.filter(c => c.flags.length > 0), [scored]);
  const [sel, setSel] = useState(flagged[0]?.anonId ?? "C-104");
  const [flagIdx, setFlagIdx] = useState(0);
  const [reason, setReason] = useState("");
  const [question, setQuestion] = useState("");
  const c = scored.find(x => x.anonId === sel) ?? flagged[0];
  const flag = c?.flags[flagIdx];

  const onDecide = async (d: ReviewDecision) => {
    if (!flag) return;
    if (d !== "approve" && reason.trim().length < 5) {
      alert(m("reasonRequired"));
      return;
    }
    await decideFlag(flag.id, d, reason, d === "request_info" ? question.trim() || m("askFollowup") : undefined);
    setReason("");
    setQuestion("");
  };

  if (!c || !flag) {
    return <Shell title={t("Human review queue", "मानव समीक्षा कतार")} subtitle={t("No open flags in this synthetic cohort.", "इस सिंथेटिक समूह में कोई खुला फ्लैग नहीं।")}><p className="rounded-2xl border border-[#e3e6eb] bg-white p-6 text-sm text-[#5f6672]">{m("noComments")}</p></Shell>;
  }

  return (
    <Shell
      title={t("Human review queue", "मानव समीक्षा कतार")}
      subtitle={t("Flags are indicators, not verdicts. Reviewers see evidence and decide. Every action is hash-chained.", "फ्लैग संकेत हैं, फैसला नहीं। समीक्षक सबूत देखकर निर्णय लेते हैं। हर कार्रवाई हैश-चेन में जाती है।")}
      aside={<span className="rounded-full bg-[#fff3f1] px-3 py-1.5 text-xs font-semibold text-[#d14a3a]">{flagged.length} {t("open case(s)", "खुले मामले")}</span>}
    >
      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white">
            <div className="border-b border-[#e3e6eb] px-4 py-3"><h2 className="font-display text-base font-700">{t("Flagged submissions", "फ्लैग किए सबमिशन")}</h2></div>
            <div className="divide-y divide-[#f0f2f5]">
              {flagged.map(f => (
                <button key={f.anonId} onClick={() => { setSel(f.anonId); setFlagIdx(0); }} aria-current={sel === f.anonId} className={`w-full px-4 py-4 text-left hover:bg-[#fafbfc] ${sel === f.anonId ? "bg-[#f7f9ff]" : ""}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-code font-semibold">{f.anonId}</span>
                    <span className="text-xs text-[#7a828f]">{decisions[f.anonId] ? t("decided", "निर्णय हो गया") : t("open", "खुला")}</span>
                  </div>
                  <p className="mt-1 text-sm text-[#3f4650]">{f.flags.map(x => x.signal).join(" · ")}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-4">
            <h3 className="flex items-center gap-2 font-display text-base font-700"><History size={16} className="text-[#5f6672]"/>{t("Decision history", "निर्णय इतिहास")}</h3>
            <div className="mt-3 space-y-2">
              {reviewRecords.length === 0 ? <p className="text-xs text-[#7a828f]">{m("noComments")}</p> : reviewRecords.slice(0, 6).map(r => (
                <div key={`${r.flagId}-${r.decidedAt}`} className="rounded-lg bg-[#f8f9fb] p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2"><span className="font-code font-semibold">{r.anonId}</span><span className="text-[#5f6672]">{r.decision}</span></div>
                  <p className="mt-1 text-[#3f4650]">{r.comment}</p>
                  {r.question && <p className="mt-1 text-[#7a828f]">{m("askFollowup")}: {r.question}</p>}
                  <p className="mt-1 text-[#9aa1ab]">{r.decidedAt} · {r.reviewer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5f6672]">{t("Reviewing", "समीक्षा")}</p>
                <h2 className="mt-1 font-code text-2xl font-semibold">{c.anonId}</h2>
                <p className="mt-1 text-sm text-[#5f6672]">{m("blindShortlist")} {c.total.toFixed(1)} · {t("tests", "टेस्ट")} {c.tests.filter(x => x.passed).length}/{c.tests.length} · {t("hidden pass", "हिडन पास")} {c.hiddenPassRate}%</p>
              </div>
              {decisions[c.anonId] && <span className="rounded-full bg-[#eef3ff] px-3 py-1 text-xs font-semibold text-[#163ea8]">{t("Decision:", "निर्णय:")} {decisions[c.anonId]}</span>}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {c.flags.map((f, i) => (
                <button key={f.id} onClick={() => setFlagIdx(i)} aria-pressed={flagIdx === i} className={`min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold ${flagIdx === i ? "border-[#d14a3a] bg-[#fff6f5] text-[#b83d30]" : "border-[#e3e6eb] text-[#5f6672] hover:bg-[#f6f7f9]"}`}>{f.signal}</button>
              ))}
            </div>
            <div className="mt-3 rounded-xl border border-[#fde3df] bg-[#fff8f7] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#b83d30]"><AlertTriangle size={15}/>{flag.signal} <span className="rounded-full bg-white px-2 py-0.5 text-[11px]">{flag.severity}</span></div>
              <p className="mt-2 text-sm leading-6 text-[#5a3a38]">{flag.reason}</p>
              <p className="mt-2 text-xs text-[#8a5a58]">{m("flagIndicator")} {t("Linked evidence:", "सबूत:")} {flag.evidenceRefs.join(", ")}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h3 className="font-display text-base font-700">{t("Evidence snapshot", "सबूत स्नैपशॉट")}</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-[#f8f9fb] p-3">
                <div className="text-xs font-semibold text-[#5f6672]">{m("explanation")}</div>
                <p className="mt-2 text-sm leading-6 text-[#3f4650]">“{c.explanation}”</p>
              </div>
              <div className="rounded-xl bg-[#f8f9fb] p-3">
                <div className="text-xs font-semibold text-[#5f6672]">{m("interview")}</div>
                <ul className="mt-2 space-y-1.5 text-sm text-[#3f4650]">
                  {c.interview.map((q, i) => <li key={i} className="flex gap-2"><span className={q.hit ? "text-[#1a8a5c]" : "text-[#d14a3a]"}>{q.hit ? "✓" : "✕"}</span><span className="line-clamp-2">{q.answer}</span></li>)}
                </ul>
              </div>
            </div>
            <div className="mt-3 rounded-xl bg-[#f8f9fb] p-3">
              <div className="text-xs font-semibold text-[#5f6672]">{t("Code (excerpt)", "कोड (अंश)")}</div>
              <pre className="mt-2 overflow-auto font-code text-[12px] leading-5 text-[#4b5563]">{c.submission.split("\n").slice(0, 14).join("\n")}</pre>
            </div>
            {c.interviewQuestions.length > 0 && (
              <div className="mt-3 rounded-xl border border-[#eef0f3] p-3">
                <div className="text-xs font-semibold text-[#5f6672]">{t("Generated follow-up targets", "जेनरेटेड फॉलो-अप लक्ष्य")}</div>
                <ul className="mt-2 space-y-1 text-xs text-[#5f6672]">{c.interviewQuestions.map(q => <li key={q.id} className="font-code">{q.targetRegion}: {q.question}</li>)}</ul>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h3 className="font-display text-base font-700">{t("Decision (audited)", "निर्णय (ऑडिटेड)")}</h3>
            <input value={question} onChange={e => setQuestion(e.target.value)} placeholder={m("askFollowup")} className="mt-3 min-h-11 w-full rounded-xl border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" />
            <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder={m("reasonRequired")} className="mt-2 h-20 w-full rounded-xl border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" />
            <div className="mt-3 flex flex-wrap gap-2">
              {actions.map(a => (
                <button key={a.id} onClick={() => void onDecide(a.id)} className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${a.cls}`}><a.icon size={15}/>{m(a.key)}</button>
              ))}
              <button onClick={() => decide(c.anonId, "approve")} className="ml-auto min-h-11 rounded-lg border border-[#d7dbe2] px-3 py-2 text-xs font-semibold text-[#5f6672]">{t("Close case without flag action", "फ्लैग कार्रवाई के बिना केस बंद करें")}</button>
            </div>
            <p className="mt-2 text-[11px] text-[#7a828f]">{t("Latest audit entries:", "नवीनतम ऑडिट:")} {audit.slice(-3).map(a => a.action).join(" · ")}</p>
          </div>
        </div>
      </div>
    </Shell>
  );
}
