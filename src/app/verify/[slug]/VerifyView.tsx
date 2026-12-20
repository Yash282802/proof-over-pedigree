"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";
import type { SkillPassport } from "@/lib/types";

type VerifyResult = { valid: boolean; passport?: SkillPassport; reason?: string };

export default function VerifyView({ slug }: { slug: string }) {
  const { t, m } = useApp();
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [viewer, setViewer] = useState<"public" | "employer">("public");

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/v1/passports/${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then(async r => ({ ...(await r.json() as VerifyResult), status: r.status }))
      .then(data => { if (!cancelled) setResult({ valid: data.valid, passport: data.passport, reason: data.reason }); })
      .catch(() => { if (!cancelled) setResult({ valid: false, reason: "Verification service unavailable" }); });
    return () => { cancelled = true; };
  }, [slug]);

  const p = result?.passport;
  const canShow = (field: keyof SkillPassport["visibility"]) => p?.visibility[field] === "public" || (viewer === "employer" && p?.visibility[field] === "employer");

  return (
    <Shell
      title={t("Passport verification", "पासपोर्ट सत्यापन")}
      subtitle={t("Signature is checked against the code, then revocation is checked against the registry.", "पहले कोड के विरुद्ध हस्ताक्षर जाँचा जाता है, फिर रजिस्ट्री से रद्द करना जाँचा जाता है।")}
      aside={<label className="flex min-h-11 items-center gap-2 text-xs font-semibold text-[#5f6672]">{m("viewer")}<select value={viewer} onChange={e => setViewer(e.target.value as typeof viewer)} className="min-h-11 rounded-lg border border-[#d7dbe2] bg-white px-2 text-xs"><option value="public">{t("Public", "सार्वजनिक")}</option><option value="employer">{m("company")}</option></select></label>}
    >
      {!result ? <div className="rounded-2xl bg-white p-6 text-sm text-[#5f6672]">{t("Verifying...", "सत्यापित हो रहा...")}</div> : (
        <div className="mx-auto max-w-3xl">
          <div className={`rounded-2xl border p-5 ${result.valid ? "border-[#b9e5ce] bg-[#edf8f2]" : "border-[#f1cfca] bg-[#fff3f1]"}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-700">{result.valid ? t("Signature valid", "हस्ताक्षर मान्य") : t("Verification failed", "सत्यापन विफल")}</h2>
              <span className="font-code text-xs">{result.reason ?? (result.valid ? "OK" : "")}</span>
            </div>
            {p && <p className="mt-2 text-sm text-[#3f4650]">{p.id} · {p.status} · {p.subjectAnonId}</p>}
          </div>

          {p && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
                <h3 className="font-display text-base font-700">{t("Verification payload", "सत्यापन पेलोड")}</h3>
                <dl className="mt-3 space-y-2 text-sm">
                  <div><dt className="text-xs text-[#7a828f]">{t("Methodology", "पद्धति")}</dt><dd className="font-code">{p.methodologyVersion}</dd></div>
                  <div><dt className="text-xs text-[#7a828f]">{t("Outcome", "नतीजा")}</dt><dd>{p.verificationOutcome}</dd></div>
                  <div><dt className="text-xs text-[#7a828f]">{t("Evidence hash", "सबूत हैश")}</dt><dd className="break-all font-code text-xs">{p.evidenceHash}</dd></div>
                  <div><dt className="text-xs text-[#7a828f]">{t("Signature", "हस्ताक्षर")}</dt><dd className="break-all font-code text-xs">{p.signature}</dd></div>
                </dl>
              </div>
              <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
                <h3 className="font-display text-base font-700">{m("visibility")}</h3>
                <ul className="mt-3 space-y-2 text-sm">
                  <li className="flex items-center justify-between gap-2"><span className="text-[#5f6672]">{t("Skills", "कौशल")}</span><span className="font-code text-xs">{canShow("skills") ? p.skills.map(s => `${s.name} (${s.band})`).join(", ") : t("Hidden by visibility", "दृश्यता से छिपा")}</span></li>
                  <li className="flex items-center justify-between gap-2"><span className="text-[#5f6672]">{t("Score band", "स्कोर बैंड")}</span><span className="font-code text-xs">{canShow("scoreBand") ? p.verificationOutcome : t("Hidden by visibility", "दृश्यता से छिपा")}</span></li>
                  <li className="flex items-center justify-between gap-2"><span className="text-[#5f6672]">{t("Assessment date", "मूल्यांकन तारीख")}</span><span className="font-code text-xs">{canShow("assessmentDate") ? p.issuedAt : t("Hidden by visibility", "दृश्यता से छिपा")}</span></li>
                </ul>
                <p className="mt-3 text-[11px] text-[#7a828f]">{m("noIdentityReachable")}</p>
              </div>
            </div>
          )}

          <p className="mt-4 text-sm"><Link href="/passport" className="font-semibold text-[#1f5eff] hover:underline">{t("Back to passports", "पासपोर्ट पर वापस")}</Link></p>
        </div>
      )}
    </Shell>
  );
}
