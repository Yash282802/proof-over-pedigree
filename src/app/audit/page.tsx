"use client";
import { useMemo } from "react";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";
import { computeBiasReport } from "@/lib/engine";
import { ShieldCheck, ShieldAlert } from "lucide-react";

export default function AuditPage() {
  const { t, m, audit, auditValid, scored, baseline, shortlist } = useApp();
  const baseSorted = useMemo(() => [...baseline].sort((a, b) => b.score - a.score), [baseline]);
  const baseRows = useMemo(() => baseSorted.map((r, i) => ({ ...r, rank: i + 1, shortlisted: i < 2 })), [baseSorted]);
  const blindBias = useMemo(() => computeBiasReport(scored, shortlist, "blind"), [scored, shortlist]);
  const baseBias = useMemo(() => computeBiasReport(scored, baseRows.map(r => ({ anonId: r.anonId, rank: r.rank, total: r.score, shortlisted: r.shortlisted, baselineRank: r.rank, delta: 0, reason: "baseline" })), "baseline"), [scored, baseRows]);

  const blindTop = shortlist.filter(r => r.shortlisted).map(r => r.anonId);
  const baseTop = baseRows.filter(r => r.shortlisted).map(r => r.anonId);
  const tiers = ["well-known", "average", "unranked"] as const;

  return (
    <Shell title={t("Audit & transparency", "ऑडिट और पारदर्शिता")} subtitle={t("Hash-chained action log, computed shortlists, and bias metrics shown plainly.", "हैश-चेन एक्शन लॉग, कैल्कुलेटेड शॉर्टलिस्ट और bias मेट्रिक्स साफ़ तौर पर।")}>
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-700">{t("Audit log (append-only)", "ऑडिट लॉग (append-only)")}</h2>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${auditValid ? "bg-[#edf8f2] text-[#1a8a5c]" : "bg-[#fff3f1] text-[#d14a3a]"}`}>
              {auditValid ? <ShieldCheck size={14}/> : <ShieldAlert size={14}/>}{auditValid ? m("auditChainValid") : m("auditChainInvalid")}
            </span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-[#e3e6eb] text-left text-[#6b7280]"><th className="py-2 pr-2">#</th><th className="py-2 pr-2">{t("action", "क्रिया")}</th><th className="py-2 pr-2">{t("target", "टारगेट")}</th><th className="py-2 pr-2">{t("time", "समय")}</th><th className="py-2">{t("SHA-256 hash", "SHA-256 हैश")}</th></tr></thead>
              <tbody>
                {audit.map(r => (
                  <tr key={r.seq} className="border-b border-[#f3f4f6] align-top">
                    <td className="py-2 pr-2 font-code text-[#7a828f]">{r.seq}</td>
                    <td className="py-2 pr-2 font-code text-[#3f4650]">{r.action}</td>
                    <td className="py-2 pr-2 font-code">{r.target}</td>
                    <td className="py-2 pr-2 text-[#6b7280]">{r.at}</td>
                    <td className="py-2 font-code text-[#6b7280]">{r.hash}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[#7a828f]">{t("hash = SHA-256(seq + action + target + actor + payload + at + prevHash). Verification recomputes every link.", "hash = SHA-256(seq + action + target + actor + payload + at + prevHash)। हर लिंक दोबारा कैल्कुलेट होकर सत्यापित होता है।")}</p>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h2 className="font-display text-base font-700">{t("How the two lists were computed", "दोनों सूचियाँ कैसे बनीं")}</h2>
            <div className="mt-3 space-y-3 text-sm text-[#3f4650]">
              <div className="rounded-xl bg-[#f8f9fb] p-3">
                <div className="font-semibold text-[#14161a]">{t("Blind list (skill-based)", "ब्लाइंड सूची (कौशल-आधारित)")}</div>
                <p className="mt-1 text-xs leading-5 text-[#5f6672]">total = 0.30×functional + 0.25×problem + 0.15×quality + 0.20×understanding + 0.10×evidence. Functional uses real public tests plus simulated hidden results; understanding uses follow-up answers against code.</p>
                <p className="mt-2 text-xs">{t("Result:", "परिणाम:")} <span className="font-code font-semibold">{blindTop.join(", ")}</span> · {t("rank 1", "रैंक 1")} <span className="font-code font-semibold">{shortlist[0]?.anonId}</span> ({shortlist[0]?.total.toFixed(1)})</p>
              </div>
              <div className="rounded-xl bg-[#f8f9fb] p-3">
                <div className="font-semibold text-[#14161a]">{t("Résumé baseline (documented stand-in)", "Résumé बेसलाइन (दस्तावेज़ित)")}</div>
                <p className="mt-1 text-xs leading-5 text-[#5f6672]">baseline = 0.5×college_tier_score + 0.3×marks + 0.2×keyword_match. Tier: well-known=95, average=65, unranked=30.</p>
                <p className="mt-2 text-xs">{t("Result:", "परिणाम:")} <span className="font-code font-semibold">{baseTop.join(", ")}</span> · {t("rank 1", "रैंक 1")} <span className="font-code font-semibold">{baseSorted[0]?.anonId}</span> ({baseSorted[0]?.score.toFixed(1)})</p>
              </div>
              <div className="rounded-xl border border-[#dbe7ff] bg-[#f3f7ff] p-3 text-xs text-[#23407a]">
                <span className="font-semibold">{m("whyChanged")}: </span>
                {shortlist.map(r => `${r.anonId} ${r.baselineRank}→${r.rank}`).join(" · ")}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h2 className="font-display text-base font-700">{m("biasPanel")}</h2>
            <p className="mt-1 text-xs text-[#7a828f]">{t("Synthetic cohort only; not evidence of real adverse impact.", "केवल सिंथेटिक समूह; वास्तविक adverse impact का प्रमाण नहीं।")}</p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="border-b border-[#e3e6eb] text-left text-[#6b7280]"><th className="py-2 pr-2">{t("college tier", "कॉलेज टियर")}</th><th className="py-2 pr-2">{t("blind selection", "ब्लाइंड चयन")}</th><th className="py-2 pr-2">{t("baseline selection", "बेसलाइन चयन")}</th><th className="py-2 pr-2">{m("adverseImpactRatio")}</th><th className="py-2">{t("mean blind score", "औसत ब्लाइंड स्कोर")}</th></tr></thead>
                <tbody>
                  {tiers.map(tier => (
                    <tr key={tier} className="border-b border-[#f3f4f6]">
                      <td className="py-2 pr-2 font-code">{tier}</td>
                      <td className="py-2 pr-2">{blindBias.selectionRate[tier]}%</td>
                      <td className="py-2 pr-2">{baseBias.selectionRate[tier]}%</td>
                      <td className="py-2 pr-2">{blindBias.adverseImpactRatio}</td>
                      <td className="py-2">{blindBias.scoreByTier[tier]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] text-[#7a828f]">{t("Ratios are computed from this 4-candidate demo; zero-selection groups make them unstable.", "अनुपात 4 उम्मीदवारों के डेमो से निकाले गए हैं; शून्य-चयन समूह इन्हें अस्थिर बनाते हैं।")}</p>
          </div>

          <div className="rounded-2xl border border-[#fff0cc] bg-[#fffaf0] p-5">
            <h2 className="font-display text-base font-700 text-[#6a4a00]">{m("limitations")}</h2>
            <ul className="mt-2 space-y-1.5 text-sm text-[#7a5a00]">
              <li>• {t("Tiny synthetic cohort (4 candidates). Not statistically generalizable.", "छोटा सिंथेटिक समूह (4 उम्मीदवार)। सांख्यिकीय सामान्यीकरण नहीं।")}</li>
              <li>• {t("Blind scoring reduces one bias channel; it does not eliminate bias.", "ब्लाइंड स्कोरिंग एक bias चैनल कम करता है; bias खत्म नहीं करता।")}</li>
              <li>• {t("LLM scoring, quote verification, hidden tests, and employer verification are simulated; public tests run in the browser.", "LLM स्कोरिंग, कोट वेरिफिकेशन, हिडन टेस्ट और एम्प्लॉयर वेरिफिकेशन सिमुलेटेड हैं; पब्लिक टेस्ट ब्राउज़र में चलते हैं।")}</li>
              <li>• {m("allDataSynthetic")}</li>
            </ul>
          </div>
        </div>
      </div>
    </Shell>
  );
}
