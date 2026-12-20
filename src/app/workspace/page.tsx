"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";
import { runPublicTests, type RunResult } from "@/lib/runner";
import { Play, Send, Save, Clock, AlertTriangle, CheckCircle2, XCircle, History } from "lucide-react";

const START_SECONDS = 42 * 60 + 18;

export default function WorkspacePage() {
  const { task, drafts } = useApp();
  const solutionFile = Object.keys(task.files)[0] ?? "solution.js";
  const seedKey = `${task.id}:${solutionFile}`;
  const initialCode = drafts[task.id] ?? task.files[solutionFile] ?? "";
  return <WorkspaceEditor key={seedKey} initialCode={initialCode} solutionFile={solutionFile} />;
}

function WorkspaceEditor({ initialCode, solutionFile }: { initialCode: string; solutionFile: string }) {
  const { t, m, task, rubric, lowData, online, versions, saveDraft, submitWork, scored, interviewAnswers, answerInterview, notify } = useApp();
  const fileNames = useMemo(() => Object.keys(task.files), [task]);
  const [code, setCode] = useState(initialCode);
  const [tab, setTab] = useState(solutionFile);
  const [results, setResults] = useState<RunResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(START_SECONDS);
  const [savedAt, setSavedAt] = useState(t("just now", "अभी"));
  const [status, setStatus] = useState<"editing" | "submitted">("editing");
  const [confirm, setConfirm] = useState(false);
  const [explanation, setExplanation] = useState("");
  const savedRef = useRef(code);
  const c = scored.find(x => x.anonId === "C-101") ?? scored[0];
  const answers = interviewAnswers[c?.anonId ?? "C-101"] ?? {};

  useEffect(() => { if (status !== "editing") return; const id = setInterval(() => setSeconds(s => Math.max(0, s - 1)), 1000); return () => clearInterval(id); }, [status]);
  useEffect(() => {
    if (status !== "editing") return;
    const id = setInterval(() => {
      if (savedRef.current !== code) {
        savedRef.current = code;
        void saveDraft(task.id, code).then(() => setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })));
      }
    }, 10000);
    return () => clearInterval(id);
  }, [code, status, task.id, saveDraft]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const passCount = results?.filter(r => r.passed).length ?? 0;

  const run = async () => {
    setRunning(true);
    setResults(await runPublicTests(code));
    setRunning(false);
  };

  const submit = async () => {
    await submitWork(task.id, code, explanation);
    setStatus("submitted");
    setConfirm(false);
  };

  return (
    <Shell
      title={t("Candidate workspace", "उम्मीदवार वर्कस्पेस")}
      subtitle={`${t("Anon ID", "Anon ID")}: C-101 · ${t("Task", "टास्क")}: ${task.title}`}
      aside={<div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#e3e6eb] bg-white px-3 py-2 font-code"><Clock size={15} className="text-[#c07a00]"/>{mm}:{ss}</span>
        <span className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#e3e6eb] bg-white px-3 py-2 text-[#5f6672]"><Save size={14} className="text-[#1a8a5c]"/>{online ? m("autosaved") : m("offline")} {savedAt}</span>
      </div>}
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <div className="rounded-2xl border border-[#e3e6eb] bg-white">
          <div className="border-b border-[#e3e6eb] px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#5f6672]">{m("taskBrief")}</p>
            <h2 className="mt-1 font-display text-lg font-700">{task.title}</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#3f4650]">{t(task.statement, task.statementHi)}</p>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto border-b border-[#e3e6eb] px-3 pt-2">
            {fileNames.map(f => (
              <button key={f} onClick={() => setTab(f)} aria-pressed={tab === f} className={`shrink-0 rounded-t-md px-3 py-2 text-xs font-medium ${tab === f ? "border border-b-0 border-[#e3e6eb] bg-[#f6f7f9] text-[#14161a]" : "text-[#5f6672] hover:text-[#14161a]"}`}>{f}</button>
            ))}
            <span className="ml-auto shrink-0 pb-2 pr-1 text-[11px] text-[#7a828f]">{lowData ? t("Plain editor (low-data)", "प्लेन एडिटर (लो-डेटा)") : t("Editor", "एडिटर")}</span>
          </div>
          <div className="p-3">
            {tab === solutionFile ? (
              <textarea value={code} onChange={e => setCode(e.target.value)} disabled={status === "submitted"} spellCheck={false} aria-label={solutionFile}
                className="h-[380px] w-full resize-y rounded-xl border border-[#e3e6eb] bg-[#fbfcfd] p-4 font-code text-[13px] leading-6 outline-none focus:border-[#8fb0ff] disabled:opacity-70" />
            ) : (
              <pre className="h-[380px] overflow-auto rounded-xl border border-[#e3e6eb] bg-[#fbfcfd] p-4 font-code text-[13px] leading-6 text-[#4b5563]">{task.files[tab]}</pre>
            )}
          </div>
          <div className="border-t border-[#e3e6eb] px-4 py-3">
            <label className="text-xs font-semibold text-[#5f6672]" htmlFor="explanation">{t("Explain your implementation", "अपने समाधान की व्याख्या करें")}</label>
            <textarea id="explanation" value={explanation} onChange={e => setExplanation(e.target.value)} disabled={status === "submitted"} placeholder={t("What did you build and which edge case did you handle?", "आपने क्या बनाया और कौन सा edge case संभाला?")} className="mt-2 h-20 w-full rounded-xl border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff] disabled:opacity-70" />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button onClick={run} disabled={running || status === "submitted"} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d7dbe2] bg-white px-4 py-2 text-sm font-semibold hover:bg-[#f6f7f9] disabled:opacity-50"><Play size={15}/>{running ? t("Running...", "चल रहा...") : `${m("publicTests")} ${t("(browser)", "(ब्राउज़र)")}`}</button>
              <button onClick={() => setConfirm(true)} disabled={status === "submitted"} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1f5eff] px-4 py-2 text-sm font-semibold text-white hover:bg-[#184fd6] disabled:opacity-50"><Send size={15}/>{status === "submitted" ? t("Submitted", "सबमिट हो गया") : m("submitWork")}</button>
              <button onClick={() => void saveDraft(task.id, code).then(() => notify(m("autosaved")))} disabled={status === "submitted"} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d7dbe2] px-4 py-2 text-sm font-semibold text-[#5f6672] disabled:opacity-50"><Save size={15}/>{t("Save now", "अभी सेव करें")}</button>
              {status === "submitted" && <span className="ml-auto text-sm font-medium text-[#1a8a5c]">{t("Submission received (simulated).", "सबमिशन प्राप्त (सिमुलेटेड)।")}</span>}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-700">{m("publicTests")}</h3>
              <span className="text-xs text-[#5f6672]">{results ? `${passCount}/${results.length} ${t("passing", "पास")}` : t("Not run yet", "अभी नहीं चला")}</span>
            </div>
            <div className="mt-3 space-y-2">
              {(results ?? task.publicTests.map((name, i) => ({ id: `T-0${i + 1}`, name, passed: false }))).map(r => (
                <div key={r.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#eef0f3] px-3 py-2.5">
                  <div className="flex items-center gap-2 text-sm"><span className="font-code text-xs text-[#7a828f]">{r.id}</span><span>{r.name}</span></div>
                  {results ? (r.passed ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1a8a5c]"><CheckCircle2 size={14}/>{m("testPassed")}</span> : <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#d14a3a]"><XCircle size={14}/>{m("testFailed")}</span>) : <span className="text-xs text-[#9aa1ab]">{t("pending", "बाकी")}</span>}
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-[#8a5a00]">{t("Hidden tests are simulated on submit; passing public tests does not guarantee full score.", "सबमिट पर हिडन टेस्ट सिमुलेटेड होते हैं; पब्लिक टेस्ट पास होने का मतलब पूरा स्कोर नहीं।")}</p>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-4">
            <h3 className="font-display text-base font-700">{t("Rubric (frozen)", "रूब्रिक (लॉक)")}</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#3f4650]">
              {rubric.criteria.map(cr => <li key={cr.key} className="flex justify-between gap-3"><span>{cr.label}</span><span className="font-code text-[#5f6672]">{cr.weight}% · {cr.method}</span></li>)}
            </ul>
            <p className="mt-2 text-[11px] text-[#7a828f]">{m("sumCheck")}: {rubric.criteria.reduce((s, c) => s + c.weight, 0)}% · v{rubric.version} · {rubric.frozenAt}</p>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-4">
            <h3 className="flex items-center gap-2 font-display text-base font-700"><History size={16} className="text-[#5f6672]"/>{t("Version history", "वर्ज़न इतिहास")}</h3>
            <div className="mt-3 space-y-2">
              {versions.length === 0 ? <p className="text-xs text-[#7a828f]">{t("No saved versions yet.", "अभी कोई सेव किया वर्ज़न नहीं।")}</p> : versions.slice().reverse().map(v => (
                <div key={v.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#f8f9fb] p-2.5 text-xs">
                  <span className="font-code">{v.id}</span><span className="text-[#5f6672]">{v.savedAt} · {v.byteSize} {t("bytes", "बाइट्स")}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-4">
            <h3 className="font-display text-base font-700">{m("askFollowup")}</h3>
            <p className="mt-1 text-xs text-[#7a828f]">{t("Generated from your own submitted code after scoring.", "स्कोरिंग के बाद आपके अपने कोड से जेनरेटेड।")}</p>
            <div className="mt-3 space-y-3">
              {c?.interviewQuestions.map(q => (
                <div key={q.id} className="rounded-xl border border-[#eef0f3] p-3">
                  <p className="text-sm font-medium">{q.question}</p>
                  <p className="mt-1 text-[11px] text-[#7a828f]">{t("targets", "लक्ष्य")}: {q.targetRegion}</p>
                  <textarea value={answers[q.id] ?? ""} onChange={e => void answerInterview(c.anonId, { [q.id]: e.target.value })} disabled={status !== "submitted"} placeholder={m("submitAnswer")} className="mt-2 h-16 w-full rounded-lg border border-[#e3e6eb] p-2 text-sm outline-none focus:border-[#8fb0ff] disabled:opacity-60" />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#fff0cc] bg-[#fffaf0] p-4 text-sm text-[#7a5a00]">
            <div className="flex items-start gap-2"><AlertTriangle size={16} className="mt-0.5 shrink-0"/><p>{m("allDataSynthetic")} {t("Do not enter real personal data.", "असली व्यक्तिगत डेटा न डालें।")}</p></div>
          </div>
        </div>
      </div>

      {confirm && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-700">{t("Submit final solution?", "अंतिम समाधान सबमिट करें?")}</h3>
            <p className="mt-2 text-sm text-[#5f6672]">{t("Your latest saved version and explanation will be scored. Editing stops after submit (simulated).", "आपका अंतिम सेव वर्ज़न और व्याख्या स्कोर होगी। सबमिट के बाद एडिट बंद (सिमुलेटेड)।")}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setConfirm(false)} className="min-h-11 rounded-lg border border-[#d7dbe2] px-4 py-2 text-sm font-medium">{t("Cancel", "रद्द करें")}</button>
              <button onClick={() => void submit()} className="min-h-11 rounded-lg bg-[#1f5eff] px-4 py-2 text-sm font-semibold text-white">{t("Confirm submit", "सबमिट पुष्टि करें")}</button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
