"use client";
import { useEffect } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";

const endpoints = [
  ["POST", "/api/v1/auth/register"],
  ["POST", "/api/v1/auth/login"],
  ["GET/DELETE", "/api/v1/auth/session"],
  ["GET/POST", "/api/v1/passports"],
  ["GET", "/api/v1/passports/[slug]"],
  ["POST", "/api/v1/passports/[slug]/revoke"],
  ["GET", "/api/v1/evaluation/applications"],
  ["GET", "/api/v1/evaluation/applications/[anonId]"],
];

export default function AdminPage() {
  const { t, m, currentUser, users, toggleUser, employer, verifyEmployer, audit, auditValid, passports, loadPassports, notifications } = useApp();

  useEffect(() => { void loadPassports(); }, [loadPassports]);

  return (
    <Shell title={m("admin")} subtitle={t("Demo administration for accounts, employer verification, passports, audit chain, and API surface.", "डेमो प्रशासन: खाते, कंपनी सत्यापन, पासपोर्ट, ऑडिट श्रृंखला और API सतह।")}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <h2 className="font-display text-lg font-700">{m("users")}</h2>
          <p className="mt-1 text-xs text-[#7a828f]">{currentUser ? `${currentUser.email} · ${currentUser.role}` : t("Not signed in; register a demo account to populate this list.", "साइन इन नहीं; इस सूची को भरने के लिए डेमो खाता पंजीकृत करें।")}</p>
          <div className="mt-3 space-y-2">
            {users.length === 0 ? <p className="text-sm text-[#7a828f]">{t("No users in this browser yet.", "इस ब्राउज़र में अभी कोई उपयोगकर्ता नहीं।")}</p> : users.map(u => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#eef0f3] p-3 text-sm">
                <span><span className="font-medium">{u.email}</span><span className="mt-1 block font-code text-xs text-[#7a828f]">{u.role} · {u.status}</span></span>
                <button onClick={() => toggleUser(u.id)} className="min-h-11 rounded-lg border border-[#d7dbe2] px-3 py-2 text-xs font-semibold text-[#3f4650]">{u.status === "active" ? m("disable") : m("enable")}</button>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-[#7a828f]">{t("Changing status here affects local demo state; API auth uses the session registry.", "यहाँ स्थिति बदलना लोकल डेमो स्थिति को प्रभावित करता है; API ऑथ सेशन रजिस्ट्री का उपयोग करता है।")}</p>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h2 className="font-display text-lg font-700">{m("employerVerification")}</h2>
            <p className="mt-2 text-sm text-[#5f6672]">{employer.companyName} · {employer.id}</p>
            <p className="mt-1 text-xs text-[#7a828f]">{t("Verification", "सत्यापन")}: {employer.verified ? m("verified") : m("notVerified")} · {employer.verifiedAt ?? t("Manual demo verification", "मैनुअल डेमो सत्यापन")}</p>
            {!employer.verified && <button onClick={() => void verifyEmployer()} className="mt-3 min-h-11 rounded-lg bg-[#1f5eff] px-4 py-2 text-sm font-semibold text-white">{m("verifyEmployer")}</button>}
          </div>

          <div className={`rounded-2xl border p-5 ${auditValid ? "border-[#b9e5ce] bg-[#edf8f2]" : "border-[#f1cfca] bg-[#fff3f1]"}`}>
            <h2 className="font-display text-lg font-700">{m("audit")}</h2>
            <p className="mt-1 text-sm">{auditValid ? m("auditChainValid") : m("auditChainInvalid")}</p>
            <p className="mt-1 text-xs text-[#5f6672]">{audit.length} {t("entries · SHA-256 hash chain", "प्रविष्टियाँ · SHA-256 हैश श्रृंखला")}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <h2 className="font-display text-lg font-700">{t("Passport registry", "पासपोर्ट रजिस्ट्री")}</h2>
          <div className="mt-3 space-y-2">
            {passports.length === 0 ? <p className="text-sm text-[#7a828f]">{t("No issued passports in this session.", "इस सेशन में कोई पासपोर्ट जारी नहीं।")}</p> : passports.map(p => <div key={p.id} className="rounded-lg bg-[#f8f9fb] p-3 text-xs"><span className="font-code font-semibold">{p.id}</span> · {p.status} · {p.subjectAnonId}</div>)}
          </div>
          <p className="mt-3 text-sm"><Link href="/passport" className="font-semibold text-[#1f5eff] hover:underline">{t("Manage passports", "पासपोर्ट प्रबंधित करें")}</Link></p>
        </div>

        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <h2 className="font-display text-lg font-700">{t("API surface", "API सतह")}</h2>
          <ul className="mt-3 space-y-2 font-code text-xs">
            {endpoints.map(([verb, path]) => <li key={`${verb} ${path}`} className="flex justify-between gap-3 rounded-lg bg-[#f8f9fb] p-2.5"><span className="font-semibold text-[#163ea8]">{verb}</span><span className="break-all">{path}</span></li>)}
          </ul>
          <div className="mt-3">
            <h3 className="text-sm font-semibold">{t("Notifications", "सूचनाएँ")}</h3>
            <p className="mt-1 text-xs text-[#7a828f]">{notifications.length ? notifications.map(n => n.text).join(" · ") : t("No notifications", "कोई सूचना नहीं")}</p>
          </div>
        </div>
      </div>
    </Shell>
  );
}
