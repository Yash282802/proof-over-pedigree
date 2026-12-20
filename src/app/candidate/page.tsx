"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";
import { CheckCircle2, AlertTriangle, MessageSquare, IdCard } from "lucide-react";

export default function CandidatePage() {
  const { t, m, scored, interviewAnswers } = useApp();
  const [sel, setSel] = useState("C-101");
  const c = useMemo(() => scored.find(x => x.anonId === sel) ?? scored[0], [scored, sel]);
  const answers = interviewAnswers[c.anonId] ?? {};

  return (
    <Shell
      title={t("Candidate result", "उम्मीदवार परिणाम")}
      subtitle={t("Transparent score with evidence. Identity is absent from the evaluator DTO before reveal.", "सबूत के साथ पारदर्शी स्कोर। रिवील से पहले मूल्यांकनकर्ता DTO में पहचान नहीं होती।")}
      aside={<div className="flex flex-wrap items-center gap-2">
        <select value={sel} onChange={e => setSel(e.target.value)} aria-label={t("Candidate", "उम्मीदवार")} className="min-h-11 rounded-lg border border-[#d7dbe2] bg-white px-3 py-2 text-sm">
          {scored.map(s => <option key={s.anonId} value={s.anonId}>{s.anonId} (demo)</option>)}
        </select>
        <Link href="/passport" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1f5eff] px-4 py-2 text-sm font-semibold text-white hover:bg-[#184fd6]"><IdCard size={15}/>{m("passport")}</Link>
      </div>}
    >
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5f6672]">{t("Anonymous candidate", "गुमनाम उम्मीदवार")}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2"><span className="font-code text-2xl font-semibold">{c.anonId}</span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${c.status === "Verified" ? "bg-[#edf8f2] text-[#1a8a5c]" : c.status === "Flagged" ? "bg-[#fff3f1] text-[#d14a3a]" : "bg-[#f3f4f6] text-[#5f6672]"}`}>{c.status}</span>
                </div>
                <p className="mt-1 text-sm text-[#5f6672]">{t("Submitted", "सबमिट")} {c.submittedAt} · {m("hiddenTests")} {c.hiddenPassRate}%</p>
              </div>
              <div className="text-right"><div className="text-xs text-[#5f6672]">{t("Total blind score", "कुल ब्लाइंड स्कोर")}</div><div className="font-display text-4xl font-700">{c.total.toFixed(1)}</div></div>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#eef0f3]"><div className="h-full rounded-full bg-[#1f5eff]" style={{ width: `${c.total}%` }}/></div>
            <p className="mt-3 text-xs text-[#7a828f]">{t("Score = Σ(weight × criterion score), computed in the demo engine. Flags do not change the score.", "स्कोर = Σ(वज़न × मानदंड स्कोर), डेमो इंजन में कैल्कुलेटेड। फ्लैग स्कोर नहीं बदलते।")}</p>
            {c.flags.length > 0 && <p className="mt-2 text-xs text-[#a86700]">{m("flagIndicator")} {c.flags.map(f => f.signal).join(", ")}</p>}
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h3 className="font-display text-base font-700">{t("Follow-up verification (about your code)", "फॉलो-अप सत्यापन (आपके कोड के बारे में)")}</h3>
            <div className="mt-3 space-y-3">
              {c.interviewQuestions.map(q => (
                <div key={q.id} className="rounded-xl border border-[#eef0f3] p-3">
                  <div className="flex items-start gap-2 text-sm"><MessageSquare size={15} className="mt-0.5 text-[#5f6672]"/><span className="font-medium">{q.question}</span></div>
                  <p className="mt-2 pl-6 text-sm text-[#5f6672]">“{answers[q.id] ?? q.answer ?? t("No answer yet", "अभी कोई उत्तर नहीं")}”</p>
                  <div className="mt-2 pl-6 text-xs text-[#7a828f]">{t("expected points", "अपेक्षित बिंदु")}: {q.expectedPoints.join(" · ")}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <h3 className="font-display text-base font-700">{t("Criterion breakdown (evidence-backed)", "मानदंड विवरण (सबूत-आधारित)")}</h3>
          <div className="mt-4 space-y-4">
            {c.criteria.map(cr => (
              <div key={cr.key} className="border-b border-[#f0f2f5] pb-4 last:border-0 last:pb-0">
                <div className="flex items-center justify-between gap-3">
                  <div><div className="text-sm font-semibold">{cr.label}</div><div className="text-xs text-[#7a828f]">{t("Weight", "वज़न")} {cr.weight}% · {t("by", "द्वारा")} {cr.scoredBy} · {t("confidence", "विश्वास")} {cr.confidence} · {cr.rubricVersion}</div></div>
                  <div className="font-display text-xl font-700">{cr.score.toFixed(0)}<span className="text-sm font-normal text-[#7a828f]">/100</span></div>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#eef0f3]"><div className="h-full rounded-full bg-[#4f7fff]" style={{ width: `${cr.score}%` }}/></div>
                <p className="mt-2 text-xs leading-5 text-[#5f6672]"><span className="font-semibold text-[#3f4650]">{m("evidence")}:</span> {cr.evidence}</p>
                {cr.quote && <blockquote className="mt-1 rounded-lg bg-[#f8f9fb] p-2 text-xs italic text-[#5f6672]">“{cr.quote}”</blockquote>}
                <p className="mt-1 text-xs leading-5 text-[#7a828f]">{cr.reasoning}</p>
                <p className="mt-1 font-code text-[11px] text-[#9aa1ab]">{cr.evidenceRefs.join(" · ")}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-xs">
            {c.tests.filter(x => x.passed).length > 0 ? <span className="inline-flex items-center gap-1 text-[#1a8a5c]"><CheckCircle2 size={13}/>{c.tests.filter(x => x.passed).length}/{c.tests.length} {t("tests passed", "टेस्ट पास")}</span> : <span className="inline-flex items-center gap-1 text-[#d14a3a]"><AlertTriangle size={13}/>{t("No tests passed", "कोई टेस्ट पास नहीं")}</span>}
            <Link href="/compare" className="font-semibold text-[#1f5eff] hover:underline">{m("compare")} →</Link>
          </div>
        </div>
      </div>
    </Shell>
  );
}
