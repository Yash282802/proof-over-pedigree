"use client";
import { useMemo } from "react";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";
import { computeBiasReport } from "@/lib/engine";

export default function ComparePage() {
  const { t, m, scored, baseline, shortlist, bias, changeRate } = useApp();
  const baseSorted = useMemo(() => [...baseline].sort((a, b) => b.score - a.score).map((r, i) => ({ ...r, rank: i + 1, shortlisted: i < 2 })), [baseline]);
  const baseBias = useMemo(() => computeBiasReport(scored, baseSorted.map(r => ({ anonId: r.anonId, rank: r.rank, total: r.score, shortlisted: r.shortlisted, baselineRank: r.rank, delta: 0, reason: "baseline" })), "baseline"), [scored, baseSorted]);
  const tiers = ["well-known", "average", "unranked"] as const;
  const blindTop = shortlist.filter(r => r.shortlisted).map(r => r.anonId);
  const baseTop = baseSorted.filter(r => r.shortlisted).map(r => r.anonId);

  return (
    <Shell title={t("Blind vs baseline", "ब्लाइंड बनाम बेसलाइन")} subtitle={t("Side-by-side method comparison on the same synthetic cohort. Not a hiring decision.", "वही सिंथेटिक समूह पर दो तरीकों की तुलना। यह नियुक्ति निर्णय नहीं है।")}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#dbe7ff] bg-[#f3f7ff] p-5">
          <h2 className="font-display text-lg font-700">{m("blindShortlist")}</h2>
          <p className="mt-2 font-code text-sm font-semibold text-[#23407a]">{blindTop.join(", ")}</p>
          <ul className="mt-4 space-y-2 text-sm">
            {shortlist.map(r => <li key={r.anonId} className="flex items-center justify-between gap-3 rounded-lg bg-white/70 p-3"><span className="font-code">{r.anonId}</span><span className="text-[#5f6672]">#{r.rank} · {r.total.toFixed(1)}</span></li>)}
          </ul>
          <p className="mt-3 text-xs text-[#4f6ba8]">{t("Method: Σ(weight × evidence-backed criterion score). Identity fields are not available.", "तरीका: Σ(वज़न × सबूत-आधारित मानदंड स्कोर)। पहचान फ़ील्ड उपलब्ध नहीं।")}</p>
        </div>

        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <h2 className="font-display text-lg font-700">{m("baselineShortlist")}</h2>
          <p className="mt-2 font-code text-sm font-semibold text-[#23407a]">{baseTop.join(", ")}</p>
          <ul className="mt-4 space-y-2 text-sm">
            {baseSorted.map(r => <li key={r.anonId} className="flex items-center justify-between gap-3 rounded-lg bg-[#f8f9fb] p-3"><span className="font-code">{r.anonId}</span><span className="text-[#5f6672]">#{r.rank} · {r.score.toFixed(1)}</span></li>)}
          </ul>
          <p className="mt-3 text-xs text-[#7a828f]">{t("Method: 0.5×tier + 0.3×marks + 0.2×keyword. Includes pedigree fields by design.", "तरीका: 0.5×tier + 0.3×marks + 0.2×keyword। डिज़ाइन से pedigree फ़ील्ड शामिल हैं।")}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <h2 className="font-display text-lg font-700">{m("whyChanged")}</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[#e3e6eb] text-left text-[#6b7280]"><th className="py-2 pr-3">{t("Candidate", "उम्मीदवार")}</th><th className="py-2 pr-3">{t("Baseline rank", "बेसलाइन रैंक")}</th><th className="py-2 pr-3">{t("Blind rank", "ब्लाइंड रैंक")}</th><th className="py-2">{m("rankDelta")}</th></tr></thead>
              <tbody>
                {shortlist.map(r => <tr key={r.anonId} className="border-b border-[#f3f4f6]"><td className="py-2.5 pr-3 font-code">{r.anonId}</td><td className="py-2.5 pr-3">#{r.baselineRank}</td><td className="py-2.5 pr-3">#{r.rank}</td><td className={`py-2.5 font-semibold ${r.delta > 0 ? "text-[#1a8a5c]" : r.delta < 0 ? "text-[#d14a3a]" : "text-[#6b7280]"}`}>{r.delta > 0 ? `+${r.delta}` : r.delta}</td></tr>)}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[#7a828f]">{t("Changed shortlist membership:", "शॉर्टलिस्ट सदस्यता बदली:")} {changeRate.changed}/{changeRate.total} · {t("flags never reduce a score", "फ्लैग कभी स्कोर नहीं घटाते")}</p>
        </div>

        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <h2 className="font-display text-lg font-700">{m("biasPanel")}</h2>
          <p className="mt-1 text-xs text-[#7a828f]">{t("Selection rate by synthetic college tier.", "सिंथेटिक कॉलेज टियर के अनुसार चयन दर।")}</p>
          <div className="mt-4 space-y-4">
            {tiers.map(tier => (
              <div key={tier}>
                <div className="flex items-center justify-between text-xs"><span className="font-code">{tier}</span><span className="text-[#5f6672]">{t("blind", "ब्लाइंड")} {bias.selectionRate[tier]}% · {t("baseline", "बेसलाइन")} {baseBias.selectionRate[tier]}%</span></div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#eef0f3]"><div className="h-full bg-[#1f5eff]" style={{ width: `${bias.selectionRate[tier]}%` }}/></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#eef0f3]"><div className="h-full bg-[#c9d3e8]" style={{ width: `${baseBias.selectionRate[tier]}%` }}/></div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[11px] text-[#7a828f]">{t("Four candidates only; this panel demonstrates measurement, not a fairness claim.", "केवल चार उम्मीदवार; यह पैनल माप दिखाता है, निष्पक्षता का दावा नहीं।")}</p>
        </div>
      </div>
    </Shell>
  );
}
