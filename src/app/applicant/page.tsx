"use client";
import { useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";
import type { ApplicationStatus } from "@/lib/types";
import { Briefcase, Send, CheckCircle2, FileText, ArrowRight } from "lucide-react";

const statusClass: Record<ApplicationStatus, string> = {
  Applied: "bg-[#eef3ff] text-[#163ea8]",
  "In review": "bg-[#fff7e6] text-[#a86700]",
  "Under review": "bg-[#fff1e6] text-[#a85300]",
  Scored: "bg-[#eef3ff] text-[#163ea8]",
  Shortlisted: "bg-[#edf8f2] text-[#1a8a5c]",
  Rejected: "bg-[#fdecec] text-[#b42318]",
};

export default function ApplicantPage() {
  const { t, m, jobs, applications, applyToJob, scored } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const me = scored[0];

  const statusLabel = (s: ApplicationStatus) => s === "Applied" ? t("Applied", "आवेदित") : s === "In review" ? t("In review", "समीक्षाधीन") : s === "Under review" ? m("underReview") : s === "Scored" ? t("Scored", "स्कोर हुआ") : s === "Shortlisted" ? t("Shortlisted", "शॉर्टलिस्टेड") : t("Rejected", "अस्वीकृत");
  const normalizedEmail = email.trim().toLowerCase();
  const myApplications = applications.filter(a => normalizedEmail && a.email === normalizedEmail);
  const alreadyApplied = (jobId: string) => myApplications.some(a => a.jobId === jobId);

  return (
    <Shell
      title={t("Applicant dashboard", "आवेदक डैशबोर्ड")}
      subtitle={t("See open roles, apply, and track your verification result.", "खाली पद देखें, आवेदन करें और अपना सत्यापन परिणाम देखें।")}
      aside={<div className="flex flex-wrap gap-2"><Link href="/profile" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d7dbe2] bg-white px-4 py-2.5 text-sm font-semibold text-[#5f6672] hover:bg-[#f6f7f9]">{m("profile")}</Link><Link href="/workspace" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1f5eff] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#184fd6]">{t("Open workspace", "वर्कस्पेस खोलें")} <ArrowRight size={16}/></Link></div>}
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <div className="flex items-center gap-2"><Briefcase size={18} className="text-[#1f5eff]"/><h2 className="font-display text-lg font-700">{t("Open roles", "खाली पद")}</h2></div>
          <div className="mt-4 space-y-3">
            {jobs.map(job => {
              const applied = alreadyApplied(job.id);
              return (
                <div key={job.id} className="rounded-xl border border-[#eef0f3] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">{job.title}</div>
                      <div className="mt-1 text-xs text-[#7a828f]">{job.skills.join(" · ") || t("No skills listed", "कोई कौशल नहीं")} · {job.location}</div>
                    </div>
                    <span className="rounded-full bg-[#f6f7f9] px-2.5 py-1 text-xs text-[#5f6672]">{t("Posted", "प्रकाशित")} {job.postedAt}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-[#7a828f]">{applied ? t("Application recorded", "आवेदन दर्ज") : t("Blind evaluation after apply", "आवेदन के बाद ब्लाइंड मूल्यांकन")}</span>
                    <button
                      onClick={() => applyToJob(job.id, name, email)}
                      disabled={applied || !name.trim() || !email.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f5eff] px-3 py-2 text-xs font-semibold text-white hover:bg-[#184fd6] disabled:cursor-not-allowed disabled:bg-[#c9d3e8]"
                    >
                      {applied ? <CheckCircle2 size={14}/> : <Send size={14}/>}
                      {applied ? t("Already applied", "पहले से आवेदित") : t("Apply now", "अभी आवेदन करें")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-[#7a828f]">{t("Add your details below before applying. Your name is hidden from blind reviewers.", "आवेदन करने से पहले नीचे अपना विवरण भरें। ब्लाइंड समीक्षकों से आपका नाम छिपा रहता है।")}</p>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h2 className="font-display text-lg font-700">{t("Your details", "आपका विवरण")}</h2>
            <div className="mt-4 space-y-3">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("Full name", "पूरा नाम")} className="w-full rounded-lg border border-[#d7dbe2] px-3 py-2.5 text-sm outline-none focus:border-[#8fb0ff]" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("Email", "ईमेल")} className="w-full rounded-lg border border-[#d7dbe2] px-3 py-2.5 text-sm outline-none focus:border-[#8fb0ff]" />
            </div>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <div className="flex items-center justify-between gap-2"><h2 className="font-display text-lg font-700">{t("My applications", "मेरे आवेदन")}</h2><FileText size={18} className="text-[#1f5eff]"/></div>
            <div className="mt-3 space-y-2">
              {!normalizedEmail ? (
                <p className="text-sm text-[#7a828f]">{t("Enter your email above to see your applications.", "अपने आवेदन देखने के लिए ऊपर ईमेल दर्ज करें।")}</p>
              ) : myApplications.length === 0 ? (
                <p className="text-sm text-[#7a828f]">{t("No applications from this email yet.", "इस ईमेल से अभी कोई आवेदन नहीं।")}</p>
              ) : myApplications.map(a => (
                <div key={a.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#eef0f3] px-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{jobs.find(j => j.id === a.jobId)?.title ?? t("Archived job", "पुरानी नौकरी")}</div>
                    <div className="text-xs text-[#7a828f]">{a.anonId} · {a.appliedAt}</div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass[a.status]}`}>{statusLabel(a.status)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h2 className="font-display text-lg font-700">{t("Demo verification result", "डेमो सत्यापन परिणाम")}</h2>
            <p className="mt-1 text-sm text-[#5f6672]">{t("From the sample task in the workspace.", "वर्कस्पेस के सैंपल टास्क से।")}</p>
            <div className="mt-3 flex items-end justify-between rounded-xl bg-[#f6f7f9] p-4">
              <div><div className="text-xs text-[#7a828f]">{t("Blind score", "ब्लाइंड स्कोर")}</div><div className="font-display text-3xl font-700 text-[#14161a]">{me.total.toFixed(1)}</div></div>
              <Link href="/candidate" className="text-sm font-semibold text-[#1f5eff] hover:underline">{t("View breakdown", "विवरण देखें")}</Link>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
