"use client";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";

export default function JobsPage() {
  const { t, m, jobs, applications, applyToJob, profile } = useApp();
  const [name, setName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const normalizedEmail = email.trim().toLowerCase();
  const mine = applications.filter(a => a.email === normalizedEmail);

  return (
    <Shell title={m("jobs")} subtitle={t("Apply to synthetic roles. Your identity is separated from the assessment DTO.", "सिंथेटिक पदों पर आवेदन करें। आपकी पहचान मूल्यांकन DTO से अलग रहती है।")}>
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <h2 className="font-display text-lg font-700">{t("Open roles", "खाली पद")}</h2>
          <div className="mt-4 space-y-3">
            {jobs.map(job => {
              const applied = mine.some(a => a.jobId === job.id);
              return (
                <div key={job.id} className="rounded-xl border border-[#eef0f3] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2"><div><div className="font-semibold">{job.title}</div><div className="mt-1 text-xs text-[#7a828f]">{job.skills.join(" · ") || t("No skills listed", "कोई कौशल नहीं")} · {job.location} · {job.level}</div></div><span className="rounded-full bg-[#f6f7f9] px-2.5 py-1 text-xs text-[#5f6672]">{job.status}</span></div>
                  <button onClick={() => applyToJob(job.id, name, email)} disabled={applied || !name.trim() || !email.trim()} className="mt-3 min-h-11 rounded-lg bg-[#1f5eff] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{applied ? t("Already applied", "पहले से आवेदित") : t("Apply now", "अभी आवेदन करें")}</button>
                </div>
              );
            })}
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h2 className="font-display text-lg font-700">{t("Applicant details", "आवेदक विवरण")}</h2>
            <div className="mt-3 space-y-3">
              <label className="block text-sm font-semibold" htmlFor="jobs-name">{m("fullName")}<input id="jobs-name" value={name} onChange={e => setName(e.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" /></label>
              <label className="block text-sm font-semibold" htmlFor="jobs-email">{m("email")}<input id="jobs-email" type="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" /></label>
            </div>
          </div>
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h2 className="font-display text-lg font-700">{t("My applications", "मेरे आवेदन")}</h2>
            <div className="mt-3 space-y-2">
              {mine.length === 0 ? <p className="text-sm text-[#7a828f]">{t("No applications from this email yet.", "इस ईमेल से अभी कोई आवेदन नहीं।")}</p> : mine.map(a => <div key={a.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#f8f9fb] p-3 text-sm"><span className="font-medium">{jobs.find(j => j.id === a.jobId)?.title ?? t("Archived job", "पुरानी नौकरी")}</span><span className="font-code text-xs text-[#5f6672]">{a.anonId} · {a.status}</span></div>)}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
