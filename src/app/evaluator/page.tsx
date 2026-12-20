"use client";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";
import { evaluatorDtos } from "@/lib/engine";

type Dto = ReturnType<typeof evaluatorDtos>[number];

export default function EvaluatorPage() {
  const { t, m } = useApp();
  const [items, setItems] = useState<Dto[]>(() => evaluatorDtos());
  const [source, setSource] = useState(t("local engine", "लोकल इंजन"));
  const [sel, setSel] = useState(items[0]?.anonId ?? "C-101");

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/v1/evaluation/applications", { cache: "no-store" })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then((data: { applications: Dto[] }) => { if (!cancelled && data.applications?.length) { setItems(data.applications); setSource("/api/v1/evaluation/applications"); } })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  const c = items.find(x => x.anonId === sel) ?? items[0];

  return (
    <Shell
      title={t("Evaluator workbench", "मूल्यांकनकर्ता वर्कबेंच")}
      subtitle={`${m("evaluatorDto")} · ${t("source", "स्रोत")}: ${source}`}
      aside={<span className="rounded-full bg-[#edf8f2] px-3 py-1.5 text-xs font-semibold text-[#1a8a5c]">{m("noIdentityReachable")}</span>}
    >
      {!c ? <p className="rounded-2xl bg-white p-6 text-sm text-[#5f6672]">{t("No DTOs available.", "कोई DTO उपलब्ध नहीं।")}</p> : (
        <div className="grid gap-4 lg:grid-cols-[0.7fr_1.3fr]">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-4">
            <h2 className="font-display text-base font-700">{t("Anonymised queue", "गुमनाम कतार")}</h2>
            <div className="mt-3 space-y-2">
              {items.map(item => (
                <button key={item.anonId} onClick={() => setSel(item.anonId)} aria-pressed={sel === item.anonId} className={`w-full rounded-xl border p-3 text-left ${sel === item.anonId ? "border-[#8fb0ff] bg-[#f3f7ff]" : "border-[#eef0f3] hover:bg-[#fafbfc]"}`}>
                  <div className="flex items-center justify-between gap-2"><span className="font-code font-semibold">{item.anonId}</span><span className="font-display text-lg font-700">{item.total.toFixed(1)}</span></div>
                  <p className="mt-1 text-xs text-[#5f6672]">{t("tests", "टेस्ट")} {item.tests.filter(x => x.passed).length}/{item.tests.length} · {m("hiddenTests")} {item.hiddenPassRate}% · {item.flags.length} {t("flags", "फ्लैग")}</p>
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-[#7a828f]">{t("Fields present: anonId, status, submission, explanation, tests, criteria, interview, flags. Name, email, college, and marks are absent.", "फ़ील्ड: anonId, status, submission, explanation, tests, criteria, interview, flags। नाम, ईमेल, कॉलेज और अंक अनुपलब्ध।")}</p>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-code text-2xl font-semibold">{c.anonId}</h2><span className="rounded-full bg-[#f3f4f6] px-3 py-1 text-xs font-semibold text-[#5f6672]">{c.status}</span></div>
              <p className="mt-2 text-sm text-[#5f6672]">{m("evidence")}: {c.explanation}</p>
              {c.maskedFields.length > 0 && <p className="mt-2 text-xs text-[#a86700]">{t("Masked", "छिपाया गया")}: {c.maskedFields.join(", ")}</p>}
              <pre className="mt-3 overflow-auto rounded-xl bg-[#f8f9fb] p-4 font-code text-xs leading-5 text-[#4b5563]">{c.submission}</pre>
            </div>

            <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
              <h3 className="font-display text-base font-700">{t("Criterion evidence", "मानदंड सबूत")}</h3>
              <div className="mt-3 space-y-3">
                {c.criteria.map(cr => (
                  <div key={cr.key} className="rounded-xl border border-[#eef0f3] p-3">
                    <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">{cr.label}</span><span className="font-display text-lg font-700">{cr.score.toFixed(0)}<span className="text-xs text-[#7a828f]">/100</span></span></div>
                    <p className="mt-1 text-xs text-[#5f6672]">{cr.evidence}</p>
                    {cr.quote && <blockquote className="mt-1 text-xs italic text-[#7a828f]">“{cr.quote}”</blockquote>}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
                <h3 className="font-display text-base font-700">{m("publicTests")} / {m("hiddenTests")}</h3>
                <ul className="mt-3 space-y-2 text-xs">
                  {c.tests.map(test => <li key={test.id} className="flex items-center justify-between gap-2"><span className="font-code">{test.id} {test.name}</span><span className={test.passed ? "text-[#1a8a5c]" : "text-[#d14a3a]"}>{test.visibility === "hidden" ? m("hidden") : m("public")} · {test.passed ? m("testPassed") : m("testFailed")}</span></li>)}
                </ul>
              </div>
              <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
                <h3 className="font-display text-base font-700">{m("interview")}</h3>
                <ul className="mt-3 space-y-2 text-xs text-[#3f4650]">{c.interview.map(q => <li key={q.id}><span className="font-medium">{q.question}</span><p className="mt-1 text-[#5f6672]">“{q.answer}”</p></li>)}</ul>
                {c.flags.length > 0 && <p className="mt-3 rounded-lg bg-[#fff8f7] p-2 text-[11px] text-[#b83d30]">{m("flagIndicator")} {c.flags.map(f => f.signal).join(", ")}</p>}
              </div>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
