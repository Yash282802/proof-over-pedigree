"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { useApp, type PassportVisibilityField, type PassportVisibilityValue } from "@/lib/store";

const visibilityFields: PassportVisibilityField[] = ["skills", "scoreBand", "assessmentDate"];
const visibilityValues: PassportVisibilityValue[] = ["public", "employer", "private"];

export default function PassportPage() {
  const { t, m, scored, consents, setConsent, passports, loadPassports, issuePassport, revokePassport } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [visibility, setVisibility] = useState<Record<PassportVisibilityField, PassportVisibilityValue>>({ skills: "public", scoreBand: "employer", assessmentDate: "private" });
  const consented = Boolean(consents.find(c => c.purpose === "passport_share")?.granted);
  const skills = (scored[0]?.criteria ?? []).filter(c => c.score >= 70).slice(0, 4).map(c => ({ name: c.label, band: c.score >= 85 ? "strong" : "developing" }));

  useEffect(() => { void loadPassports(); }, [loadPassports]);

  const issue = async () => {
    setBusy(true);
    setError("");
    const p = await issuePassport(skills, visibility);
    setBusy(false);
    if (!p) setError(t("Passport not issued. Consent and API service are required.", "पासपोर्ट जारी नहीं हुआ। सहमति और API सेवा आवश्यक हैं।"));
  };

  const copy = async (slug: string) => {
    const url = `${window.location.origin}/verify/${encodeURIComponent(slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(slug);
    } catch {
      setCopied("");
    }
  };

  return (
    <Shell title={m("skillPassport")} subtitle={t("An HMAC-signed, self-contained verification code with per-field visibility. No identity is embedded.", "प्रति-फ़ील्ड दृश्यता के साथ HMAC-साइन्ड, स्वयं-निहित सत्यापन कोड। इसमें पहचान नहीं होती।")}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <h2 className="font-display text-lg font-700">{t("Issue passport", "पासपोर्ट जारी करें")}</h2>
          <label className="mt-4 flex min-h-11 items-start gap-3 rounded-xl border border-[#eef0f3] p-3 text-sm">
            <input type="checkbox" checked={consented} onChange={e => setConsent("passport_share", e.target.checked)} className="mt-1 h-4 w-4" />
            <span>{m("consentPassport")}</span>
          </label>
          <div className="mt-4">
            <h3 className="text-sm font-semibold">{t("Verified skills", "सत्यापित कौशल")}</h3>
            <div className="mt-2 flex flex-wrap gap-2">{skills.length ? skills.map(s => <span key={s.name} className="rounded-full bg-[#eef3ff] px-3 py-1.5 text-xs font-semibold text-[#163ea8]">{s.name} · {s.band}</span>) : <span className="text-sm text-[#7a828f]">{t("No qualifying evidence yet.", "अभी योग्य सबूत नहीं।")}</span>}</div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {visibilityFields.map(field => (
              <label key={field} className="block text-xs font-semibold text-[#5f6672]" htmlFor={`vis-${field}`}>
                {field === "scoreBand" ? t("Score band", "स्कोर बैंड") : field === "assessmentDate" ? t("Assessment date", "मूल्यांकन तारीख") : m("skills")}
                <select id={`vis-${field}`} value={visibility[field]} onChange={e => setVisibility(prev => ({ ...prev, [field]: e.target.value as PassportVisibilityValue }))} className="mt-1 min-h-11 w-full rounded-lg border border-[#e3e6eb] bg-white p-2.5 text-sm outline-none focus:border-[#8fb0ff]">
                  {visibilityValues.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </label>
            ))}
          </div>
          {error && <p role="alert" className="mt-3 rounded-lg bg-[#fff3f1] p-3 text-sm text-[#b42318]">{error}</p>}
          <button onClick={() => void issue()} disabled={busy || !consented || skills.length === 0} className="mt-4 min-h-11 rounded-lg bg-[#1f5eff] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? t("Issuing...", "जारी हो रहा...") : t("Issue signed passport", "साइन्ड पासपोर्ट जारी करें")}</button>
          <p className="mt-3 text-[11px] text-[#7a828f]">{t("The code can be verified without a database, but revocation is checked against the in-memory registry.", "कोड डेटाबेस बिना सत्यापित हो सकता है, पर रद्द करना इन-मेमोरी रजिस्ट्री से जाँचा जाता है।")}</p>
        </div>

        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <h2 className="font-display text-lg font-700">{t("Issued passports", "जारी किए गए पासपोर्ट")}</h2>
          <div className="mt-3 space-y-3">
            {passports.length === 0 ? <p className="text-sm text-[#7a828f]">{t("No passports yet.", "अभी कोई पासपोर्ट नहीं।")}</p> : passports.map(p => (
              <div key={p.id} className="rounded-xl border border-[#eef0f3] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-code text-sm font-semibold">{p.id}</span><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${p.status === "active" ? "bg-[#edf8f2] text-[#1a8a5c]" : "bg-[#fff3f1] text-[#b42318]"}`}>{p.status}</span></div>
                <p className="mt-1 text-xs text-[#5f6672]">{p.skills.map(s => s.name).join(" · ")}</p>
                <p className="mt-1 font-code text-[10px] text-[#7a828f]">{p.signature.slice(0, 16)}…</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Link href={`/verify/${encodeURIComponent(p.slug)}`} className="min-h-11 inline-flex items-center rounded-lg border border-[#d7dbe2] px-3 py-2 text-xs font-semibold text-[#3f4650]">{t("Open verifier", "सत्यापक खोलें")}</Link>
                  <button onClick={() => void copy(p.slug)} className="min-h-11 rounded-lg border border-[#d7dbe2] px-3 py-2 text-xs font-semibold text-[#3f4650]">{copied === p.slug ? t("Copied", "कॉपी हुआ") : t("Copy link", "लिंक कॉपी करें")}</button>
                  {p.status === "active" && <button onClick={() => void revokePassport(p.slug)} className="min-h-11 rounded-lg border border-[#f1cfca] px-3 py-2 text-xs font-semibold text-[#b42318]">{t("Revoke", "रद्द करें")}</button>}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-[#7a828f]">{t("Restarting the demo clears the API registry, so old links stop verifying.", "डेमो रीस्टार्ट करने पर API रजिस्ट्री साफ़ होती है, इसलिए पुराने लिंक सत्यापित नहीं होते।")}</p>
        </div>
      </div>
    </Shell>
  );
}
