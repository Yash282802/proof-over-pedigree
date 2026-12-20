"use client";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";
import type { ConsentPurpose } from "@/lib/types";

export default function ProfilePage() {
  const { t, m, profile, updateProfile, resume, uploadResume, consents, setConsent, currentUser, logout } = useApp();

  const consentLabels: Record<ConsentPurpose, string> = {
    profile: m("consentProfile"),
    reveal: m("consentReveal"),
    passport_share: m("consentPassport"),
    data_retention: t("I consent to limited retention of this synthetic demo record.", "इस सिंथेटिक डेमो रिकॉर्ड की सीमित रिटेंशन के लिए सहमति।"),
  };

  return (
    <Shell
      title={m("profile")}
      subtitle={t("Account identity stays out of the evaluator DTO. Consent gates reveal and passport sharing.", "खाता पहचान मूल्यांकनकर्ता DTO में नहीं जाती। सहमति रिवील और पासपोर्ट शेयरिंग को नियंत्रित करती है।")}
      aside={currentUser ? <button onClick={() => void logout()} className="min-h-11 rounded-lg border border-[#d7dbe2] px-4 py-2 text-sm font-semibold text-[#5f6672]">{m("signOut")}</button> : undefined}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <h2 className="font-display text-lg font-700">{t("Identity profile", "पहचान प्रोफ़ाइल")}</h2>
          <p className="mt-1 text-xs text-[#7a828f]">{currentUser ? `${currentUser.email} · ${currentUser.role}` : m("allDataSynthetic")}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(["fullName", "email", "city", "githubUsername", "college"] as const).map(key => (
              <label key={key} className="block text-xs font-semibold text-[#5f6672]" htmlFor={`profile-${key}`}>
                {key === "fullName" ? m("fullName") : key === "email" ? m("email") : key === "city" ? m("city") : key === "college" ? m("college") : m("githubUsername")}
                <input id={`profile-${key}`} value={profile[key]} disabled={key === "email" && Boolean(currentUser)} onChange={e => updateProfile({ [key]: e.target.value })} className="mt-1 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm text-[#14161a] outline-none focus:border-[#8fb0ff] disabled:opacity-60" />
              </label>
            ))}
            <label className="block text-xs font-semibold text-[#5f6672]" htmlFor="profile-tier">{m("collegeTier")}
              <select id="profile-tier" value={profile.collegeTier} onChange={e => updateProfile({ collegeTier: e.target.value as typeof profile.collegeTier })} className="mt-1 min-h-11 w-full rounded-lg border border-[#e3e6eb] bg-white p-3 text-sm outline-none focus:border-[#8fb0ff]"><option value="unranked">unranked</option><option value="average">average</option><option value="well-known">well-known</option></select>
            </label>
            <label className="block text-xs font-semibold text-[#5f6672]" htmlFor="profile-marks">{m("marksPercentile")}
              <input id="profile-marks" type="number" min={0} max={100} value={profile.marksPercentile} onChange={e => updateProfile({ marksPercentile: Number(e.target.value) })} className="mt-1 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" />
            </label>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h2 className="font-display text-lg font-700">{m("uploadResume")}</h2>
            <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={e => { const file = e.target.files?.[0]; if (file) void uploadResume(file); }} aria-label={m("uploadResume")} className="mt-3 w-full text-sm file:min-h-11 file:rounded-lg file:border-0 file:bg-[#eef3ff] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#163ea8]" />
            {resume && <div className="mt-3 rounded-lg bg-[#f8f9fb] p-3 text-xs text-[#5f6672]"><span className="font-code font-semibold text-[#14161a]">{resume.name}</span> · {resume.size} {t("bytes", "बाइट्स")} · {resume.uploadedAt}</div>}
            <p className="mt-2 text-[11px] text-[#7a828f]">{t("Filename and a short text excerpt are kept locally; no file is uploaded to a server.", "फ़ाइल नाम और छोटा टेक्स्ट अंश लोकली रखे जाते हैं; फ़ाइल सर्वर पर अपलोड नहीं होती।")}</p>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h2 className="font-display text-lg font-700">{t("Consent records", "सहमति रिकॉर्ड")}</h2>
            <div className="mt-3 space-y-3">
              {consents.map(c => (
                <label key={c.purpose} className="flex min-h-11 items-start gap-3 rounded-xl border border-[#eef0f3] p-3 text-sm">
                  <input type="checkbox" checked={c.granted} onChange={e => setConsent(c.purpose, e.target.checked)} className="mt-1 h-4 w-4" />
                  <span><span className="font-medium">{consentLabels[c.purpose]}</span><span className="mt-1 block text-xs text-[#7a828f]">{c.updatedAt}</span></span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
