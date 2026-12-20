"use client";
import { useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";
import type { PortalRole } from "@/lib/types";

const roles: PortalRole[] = ["applicant", "company", "evaluator", "reviewer", "admin"];

export default function RegisterPage() {
  const { t, m, register, updateProfile } = useApp();
  const [form, setForm] = useState({ email: "", password: "", role: "applicant" as PortalRole, fullName: "", college: "", collegeTier: "unranked" as "unranked" | "average" | "well-known", marksPercentile: 50, city: "", githubUsername: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form, value: string | number) => setForm(prev => ({ ...prev, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    const ok = await register(form.email, form.password, form.role);
    if (ok) {
      updateProfile({
        fullName: form.fullName || form.email.split("@")[0],
        email: form.email.trim().toLowerCase(),
        college: form.college,
        collegeTier: form.collegeTier,
        marksPercentile: Number(form.marksPercentile),
        city: form.city,
        githubUsername: form.githubUsername,
      });
    } else {
      setError(t("Registration failed. The email may already exist.", "पंजीकरण विफल। ईमेल पहले से मौजूद हो सकता है।"));
    }
    setBusy(false);
  };

  return (
    <Shell title={m("createAccount")} subtitle={t("Identity is stored for the account only. Evaluators never receive these fields before reveal.", "पहचान केवल खाते के लिए रखी जाती है। रिवील से पहले मूल्यांकनकर्ताओं को ये फ़ील्ड नहीं मिलते।")}>
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#e3e6eb] bg-white p-6">
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold sm:col-span-2" htmlFor="reg-email">{m("email")}<input id="reg-email" type="email" required value={form.email} onChange={e => set("email", e.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" /></label>
          <label className="block text-sm font-semibold" htmlFor="reg-password">{m("password")}<input id="reg-password" type="password" required value={form.password} onChange={e => set("password", e.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" /></label>
          <label className="block text-sm font-semibold" htmlFor="reg-role">{t("Portal role", "पोर्टल भूमिका")}<select id="reg-role" value={form.role} onChange={e => set("role", e.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-[#e3e6eb] bg-white p-3 text-sm outline-none focus:border-[#8fb0ff]">{roles.map(r => <option key={r} value={r}>{m(r)}</option>)}</select></label>
          <label className="block text-sm font-semibold" htmlFor="reg-name">{m("fullName")}<input id="reg-name" value={form.fullName} onChange={e => set("fullName", e.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" /></label>
          <label className="block text-sm font-semibold" htmlFor="reg-college">{m("college")}<input id="reg-college" value={form.college} onChange={e => set("college", e.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" /></label>
          <label className="block text-sm font-semibold" htmlFor="reg-tier">{m("collegeTier")}<select id="reg-tier" value={form.collegeTier} onChange={e => set("collegeTier", e.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-[#e3e6eb] bg-white p-3 text-sm outline-none focus:border-[#8fb0ff]"><option value="unranked">unranked</option><option value="average">average</option><option value="well-known">well-known</option></select></label>
          <label className="block text-sm font-semibold" htmlFor="reg-marks">{m("marksPercentile")}<input id="reg-marks" type="number" min={0} max={100} value={form.marksPercentile} onChange={e => set("marksPercentile", Number(e.target.value))} className="mt-1.5 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" /></label>
          <label className="block text-sm font-semibold" htmlFor="reg-city">{m("city")}<input id="reg-city" value={form.city} onChange={e => set("city", e.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" /></label>
          <label className="block text-sm font-semibold sm:col-span-2" htmlFor="reg-github">{m("githubUsername")}<input id="reg-github" value={form.githubUsername} onChange={e => set("githubUsername", e.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" /></label>
          {error && <p role="alert" className="rounded-lg bg-[#fff3f1] p-3 text-sm text-[#b42318] sm:col-span-2">{error}</p>}
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button type="submit" disabled={busy} className="min-h-11 rounded-lg bg-[#1f5eff] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? t("Creating...", "बना रहा...") : m("continue")}</button>
            <Link href="/login" className="min-h-11 inline-flex items-center text-sm font-semibold text-[#1f5eff] hover:underline">{t("Already registered? Sign in", "पहले से पंजीकृत? साइन इन करें")}</Link>
          </div>
          <p className="text-xs text-[#7a828f] sm:col-span-2">{m("allDataSynthetic")}</p>
        </form>
      </div>
    </Shell>
  );
}
