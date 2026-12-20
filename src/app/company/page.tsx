"use client";
import { useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";
import type { ApplicationStatus } from "@/lib/types";
import { Briefcase, Users, ArrowUpRight, Plus, ShieldCheck, Sparkles, Lock } from "lucide-react";

const statusClass: Record<ApplicationStatus, string> = {
  Applied: "bg-[#eef3ff] text-[#163ea8]",
  "In review": "bg-[#fff7e6] text-[#a86700]",
  "Under review": "bg-[#fff1e6] text-[#a85300]",
  Scored: "bg-[#eef3ff] text-[#163ea8]",
  Shortlisted: "bg-[#edf8f2] text-[#1a8a5c]",
  Rejected: "bg-[#fdecec] text-[#b42318]",
};

export default function CompanyPage() {
  const { t, m, jobs, createJob, applications, advanceApplication, rubric, updateRubricWeight, freezeRubric, generateTask, generatedTask, publishAssessment, task, employer, verifyEmployer } = useApp();
  const [title, setTitle] = useState("");
  const [skills, setSkills] = useState("");
  const [location, setLocation] = useState("Remote");
  const [jd, setJd] = useState("");

  const publish = () => {
    createJob(title, skills, location);
    setTitle("");
    setSkills("");
    setLocation("Remote");
  };

  const statusLabel = (s: ApplicationStatus) => s === "Applied" ? t("Applied", "आवेदित") : s === "In review" ? t("In review", "समीक्षाधीन") : s === "Under review" ? m("underReview") : s === "Scored" ? t("Scored", "स्कोर हुआ") : s === "Shortlisted" ? t("Shortlisted", "शॉर्टलिस्टेड") : t("Rejected", "अस्वीकृत");
  const weightSum = rubric.criteria.reduce((sum, c) => sum + c.weight, 0);

  return (
    <Shell
      title={t("Company dashboard", "कंपनी डैशबोर्ड")}
      subtitle={t("Post roles, freeze a rubric before scoring, generate a work sample, then compare blind and baseline shortlists.", "पद डालें, स्कोरिंग से पहले रूब्रिक लॉक करें, कार्य नमूना जेनरेट करें, फिर ब्लाइंड और बेसलाइन सूचियाँ तुलना करें।")}
      aside={<Link href="/employer/shortlist" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1f5eff] px-4 py-2 text-sm font-semibold text-white hover:bg-[#184fd6]">{t("Open shortlist", "शॉर्टलिस्ट खोलें")} <ArrowUpRight size={16}/></Link>}
    >
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-700"><Plus size={18} className="text-[#1f5eff]"/>{t("Create a role", "पद बनाएँ")}</h2>
            <div className="mt-4 space-y-3">
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder={m("jobTitle")} aria-label={m("jobTitle")} className="min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" />
              <input value={skills} onChange={e => setSkills(e.target.value)} placeholder={m("skillsCsv")} aria-label={m("skillsCsv")} className="min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" />
              <input value={location} onChange={e => setLocation(e.target.value)} placeholder={m("location")} aria-label={m("location")} className="min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" />
              <button onClick={publish} disabled={!title.trim() || !skills.trim()} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#14161a] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Briefcase size={15}/>{t("Publish role", "पद प्रकाशित करें")}</button>
            </div>
            <div className="mt-4 space-y-2 border-t border-[#f0f2f5] pt-4">
              {jobs.map(j => <div key={j.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#f8f9fb] p-3 text-sm"><span className="font-medium">{j.title}</span><span className="text-xs text-[#5f6672]">{j.skills.join(", ")} · {j.location} · {j.status}</span></div>)}
            </div>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-700"><ShieldCheck size={18} className="text-[#1a8a5c]"/>{m("employerVerification")}</h2>
            <p className="mt-2 text-sm text-[#5f6672]">{t("Simulated verification of company domain and recruiter identity. Not a real trust signal.", "कंपनी डोमेन और रिक्रूटर पहचान का सिमुलेटेड सत्यापन। वास्तविक विश्वास संकेत नहीं।")}</p>
            <div className={`mt-3 rounded-xl p-3 text-sm ${employer.verified ? "bg-[#edf8f2] text-[#1a8a5c]" : "bg-[#fff7e6] text-[#a86700]"}`}>
              <span className="font-semibold">{employer.companyName}</span> · {employer.verified ? `${m("verified")} ${employer.verifiedAt ?? ""}` : m("notVerified")}
            </div>
            <button onClick={() => void verifyEmployer()} disabled={employer.verified} className="mt-3 min-h-11 rounded-lg border border-[#d7dbe2] px-4 py-2 text-sm font-semibold disabled:opacity-50">{m("verifyEmployer")}</button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-700">{t("Work sample and rubric", "कार्य नमूना और रूब्रिक")}</h2>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${weightSum === 100 ? "bg-[#edf8f2] text-[#1a8a5c]" : "bg-[#fff3f1] text-[#d14a3a]"}`}>{m("sumCheck")}: {weightSum}%</span>
            </div>
            <textarea value={jd} onChange={e => setJd(e.target.value)} placeholder={t("Paste a job description to generate a work sample (simulated).", "कार्य नमूना जेनरेट करने के लिए JD चिपकाएँ (सिमुलेटेड)।")} className="mt-3 h-20 w-full rounded-xl border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" />
            <div className="mt-2 flex flex-wrap gap-2">
              <button onClick={() => generateTask(jd)} disabled={!jd.trim()} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d7dbe2] px-4 py-2 text-sm font-semibold disabled:opacity-50"><Sparkles size={15}/>{m("generateTask")}</button>
              <button onClick={freezeRubric} disabled={weightSum !== 100 || Boolean(rubric.frozenAt)} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d7dbe2] px-4 py-2 text-sm font-semibold disabled:opacity-50"><Lock size={15}/>{rubric.frozenAt ? m("locked") : m("freezeRubric")}</button>
              <button onClick={publishAssessment} disabled={!rubric.frozenAt} className="min-h-11 rounded-lg bg-[#1f5eff] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{m("publishAssessment")}</button>
            </div>
            <div className="mt-4 space-y-2">
              {rubric.criteria.map(cr => (
                <div key={cr.key} className="flex flex-wrap items-center gap-3 rounded-lg bg-[#f8f9fb] p-3 text-sm">
                  <span className="min-w-0 flex-1 font-medium">{cr.label}</span>
                  <span className="text-xs text-[#7a828f]">{cr.method}</span>
                  <input type="number" min={0} max={100} value={cr.weight} disabled={Boolean(rubric.frozenAt)} onChange={e => updateRubricWeight(cr.key, Number(e.target.value))} aria-label={`${cr.label} ${t("weight", "वज़न")}`} className="h-10 w-16 rounded-lg border border-[#e3e6eb] bg-white p-2 text-sm outline-none focus:border-[#8fb0ff] disabled:opacity-60" />
                  <span className="text-xs text-[#5f6672]">%</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-[#7a828f]">{t("Active task:", "सक्रिय टास्क:")} {task.title} {generatedTask ? `· ${t("generated", "जेनरेटेड")}: ${generatedTask.title}` : ""} · {t("rubric version", "रूब्रिक वर्ज़न")} v{rubric.version}</p>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white">
            <div className="flex items-center gap-2 border-b border-[#e3e6eb] px-4 py-3"><Users size={16} className="text-[#5f6672]"/><h2 className="font-display text-base font-700">{t("Applications", "आवेदन")}</h2><span className="ml-auto text-xs text-[#7a828f]">{applications.length}</span></div>
            <div className="divide-y divide-[#f0f2f5]">
              {applications.map(a => (
                <div key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0 flex-1"><div className="font-medium">{a.name}</div><div className="text-xs text-[#7a828f]">{a.email} · {a.resumeName ?? t("no résumé", "कोई रेज़्यूमे नहीं")} · {a.appliedAt}</div></div>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass[a.status]}`}>{statusLabel(a.status)}</span>
                  <button onClick={() => advanceApplication(a.id)} disabled={a.status === "Shortlisted"} className="min-h-10 rounded-lg border border-[#d7dbe2] px-3 py-2 text-xs font-semibold disabled:opacity-50">{t("Advance", "आगे बढ़ाएँ")}</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
