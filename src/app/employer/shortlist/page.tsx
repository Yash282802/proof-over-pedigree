"use client";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";
import { Lock, Eye, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

export default function ShortlistPage() {
  const { t, m, scored, baseline, shortlist, changeRate, scoresLocked, lockScores, revealed, reveal, audit } = useApp();
  const [tab, setTab] = useState<"blind" | "baseline">("blind");

  const baseSorted = [...baseline].sort((a, b) => b.score - a.score).map((r, i) => ({ ...r, rank: i + 1, shortlisted: i < 2 }));
  const blindTop = shortlist.filter(r => r.shortlisted).map(r => r.anonId);
  const baseTop = baseSorted.filter(r => r.shortlisted).map(r => r.anonId);
  const topChanged = [...shortlist].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 3);

  const show = (anonId: string) => {
    const c = scored.find(x => x.anonId === anonId);
    if (!revealed || !c) return { label: anonId, sub: t("Identity hidden until reveal", "रिवील तक पहचान छुपी") };
    return { label: c.name, sub: `${c.college} (${c.collegeTier})` };
  };

  return (
    <Shell
      title={t("Shortlist comparison", "शॉर्टलिस्ट तुलना")}
      subtitle={t("Blind skill-based ranking vs résumé baseline. Both computed from the same synthetic candidates.", "ब्लाइंड कौशल-आधारित रैंकिंग बनाम résumé बेसलाइन। दोनों वही सिंथेटिक उम्मीदवारों से कैल्कुलेटेड।")}
      aside={<div className="flex gap-2">
        <button onClick={lockScores} disabled={scoresLocked} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d7dbe2] bg-white px-4 py-2 text-sm font-semibold disabled:opacity-50 hover:bg-[#f6f7f9]"><Lock size={15}/>{scoresLocked ? t("Scores locked", "स्कोर लॉक") : t("Lock scores", "स्कोर लॉक करें")}</button>
        <button onClick={reveal} disabled={!scoresLocked || revealed} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1f5eff] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 hover:bg-[#184fd6]"><Eye size={15}/>{revealed ? t("Identities revealed", "पहचान दिखाई") : t("Reveal identities", "पहचान दिखाएँ")}</button>
      </div>}
    >
      <div className="mb-4 grid gap-4 md:grid-cols-[1fr_auto]">
        <div className="rounded-2xl border border-[#dbe7ff] bg-[#f3f7ff] p-4 text-sm text-[#23407a]">
          <span className="font-semibold">{t("Core claim (computed):", "मुख्य दावा (कैल्कुलेटेड):")} </span>
          {t("Blind shortlist", "ब्लाइंड शॉर्टलिस्ट")} <span className="font-code font-semibold">{blindTop.join(", ")}</span>
          {" · "}{t("baseline", "बेसलाइन")} <span className="font-code font-semibold">{baseTop.join(", ")}</span>
          {" · "}{t("changed", "बदले")} {changeRate.changed}/{changeRate.total}.
          <span className="mt-1 block text-xs text-[#4f6ba8]">{t("Identity fields are unavailable to evaluators until scores are locked and the shortlist is revealed.", "स्कोर लॉक और शॉर्टलिस्ट रिवील तक मूल्यांकनकर्ताओं को पहचान फ़ील्ड दिखते नहीं।")}</span>
        </div>
        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-[#5f6672]">{t("Key rank changes", "मुख्य रैंक बदलाव")}</div>
          <div className="mt-2 flex flex-wrap gap-4">
            {topChanged.map(r => (
              <div key={r.anonId} className="text-sm"><span className="font-code font-semibold">{r.anonId}</span> <span className={r.delta > 0 ? "font-semibold text-[#1a8a5c]" : "font-semibold text-[#d14a3a]"}>{r.delta > 0 ? `+${r.delta}` : r.delta}</span></div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-[#e3e6eb] bg-white">
          <div className="flex flex-wrap items-center gap-2 border-b border-[#e3e6eb] px-4 py-3">
            <button onClick={() => setTab("blind")} aria-pressed={tab === "blind"} className={`min-h-10 rounded-lg px-3 py-2 text-sm font-semibold ${tab === "blind" ? "bg-[#14161a] text-white" : "text-[#5f6672] hover:bg-[#f6f7f9]"}`}>{t("Blind skill-based", "ब्लाइंड कौशल-आधारित")}</button>
            <button onClick={() => setTab("baseline")} aria-pressed={tab === "baseline"} className={`min-h-10 rounded-lg px-3 py-2 text-sm font-semibold ${tab === "baseline" ? "bg-[#14161a] text-white" : "text-[#5f6672] hover:bg-[#f6f7f9]"}`}>{t("Résumé baseline", "Résumé बेसलाइन")}</button>
            <span className="ml-auto text-xs text-[#7a828f]">{t("shortlist top 2", "टॉप 2 शॉर्टलिस्ट")}</span>
          </div>
          <div className="divide-y divide-[#f0f2f5]">
            {tab === "blind" ? shortlist.map(r => {
              const who = show(r.anonId);
              const DeltaIcon = r.delta > 0 ? ArrowUpRight : r.delta < 0 ? ArrowDownRight : Minus;
              return (
                <div key={r.anonId} className="px-4 py-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f3f4f6] font-display font-700">#{r.rank}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-code font-semibold">{r.anonId}</span>
                        {revealed && <span className="text-sm text-[#5f6672]">· {who.label} <span className="text-[#8a919b]">({who.sub})</span></span>}
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${r.shortlisted ? "bg-[#edf8f2] text-[#1a8a5c]" : "bg-[#f6f7f9] text-[#6b7280]"}`}>{r.shortlisted ? t("Shortlisted", "शॉर्टलिस्टेड") : t("Not shortlisted", "शॉर्टलिस्ट नहीं")}</span>
                        {r.underReview && <span className="rounded-full bg-[#fff4e5] px-2 py-0.5 text-[11px] font-semibold text-[#a86700]">{m("underReview")}</span>}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5f6672]">
                        <span className={`inline-flex items-center gap-1 font-medium ${r.delta > 0 ? "text-[#1a8a5c]" : r.delta < 0 ? "text-[#d14a3a]" : "text-[#6b7280]"}`}><DeltaIcon size={13}/>{r.delta > 0 ? `+${r.delta}` : r.delta} {t("vs baseline", "बनाम बेसलाइन")} #{r.baselineRank}</span>
                        {r.excluded && <span className="text-[#a86700]">{t("Would enter via baseline, held for review", "बेसलाइन से आता, समीक्षा के लिए रोका गया")}</span>}
                      </div>
                      <p className="mt-1 text-xs text-[#7a828f]">{r.reason}</p>
                    </div>
                    <div className="text-right"><div className="font-display text-xl font-700">{r.total.toFixed(1)}</div><div className="text-[11px] text-[#7a828f]">{t("blind score", "ब्लाइंड स्कोर")}</div></div>
                  </div>
                </div>
              );
            }) : baseSorted.map(r => {
              const row = shortlist.find(s => s.anonId === r.anonId)!;
              const invDelta = r.rank - row.rank;
              const DeltaIcon = invDelta > 0 ? ArrowUpRight : invDelta < 0 ? ArrowDownRight : Minus;
              return (
                <div key={r.anonId} className="flex items-center gap-4 px-4 py-4">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f3f4f6] font-display font-700">#{r.rank}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-code font-semibold">{r.anonId}</span>
                      {revealed && <span className="text-sm text-[#5f6672]">· {show(r.anonId).label}</span>}
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${r.shortlisted ? "bg-[#edf8f2] text-[#1a8a5c]" : "bg-[#f6f7f9] text-[#6b7280]"}`}>{r.shortlisted ? t("Shortlisted", "शॉर्टलिस्टेड") : t("Not shortlisted", "शॉर्टलिस्ट नहीं")}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5f6672]">
                      <span className={`inline-flex items-center gap-1 font-medium ${invDelta > 0 ? "text-[#1a8a5c]" : invDelta < 0 ? "text-[#d14a3a]" : "text-[#6b7280]"}`}><DeltaIcon size={13}/>{t("blind rank", "ब्लाइंड रैंक")} #{row.rank}</span>
                      <span>{t("college tier", "कॉलेज टियर")} {r.components.collegeTier} · {t("marks", "अंक")} {r.components.marks} · {t("keywords", "कीवर्ड")} {r.components.keywords}</span>
                    </div>
                  </div>
                  <div className="text-right"><div className="font-display text-xl font-700">{r.score.toFixed(1)}</div><div className="text-[11px] text-[#7a828f]">{t("baseline score", "बेसलाइन स्कोर")}</div></div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h3 className="font-display text-base font-700">{t("Baseline formula (transparent)", "बेसलाइन फॉर्मूला (पारदर्शी)")}</h3>
            <p className="mt-2 rounded-lg bg-[#f6f7f9] p-3 font-code text-xs leading-5">baseline = 0.5×tier_score + 0.3×marks + 0.2×keyword_match</p>
            <p className="mt-2 text-xs leading-5 text-[#7a828f]">{t("Tier scores (synthetic): well-known=95, average=65, unranked=30. This is a documented stand-in for common screening, not a claim about any real employer.", "टियर स्कोर (सिंथेटिक): प्रसिद्ध=95, औसत=65, unranked=30। यह सामान्य स्क्रीनिंग का दस्तावेज़ित उदाहरण है, किसी वास्तविक नियोक्ता का दावा नहीं।")}</p>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h3 className="font-display text-base font-700">{t("Why the ranking changed", "रैंकिंग क्यों बदली")}</h3>
            <ul className="mt-3 space-y-3 text-sm text-[#3f4650]">
              {topChanged.map(r => (
                <li key={r.anonId}>
                  <span className="font-code font-semibold">{r.anonId}</span>{" "}
                  {t("blind", "ब्लाइंड")} #{r.rank} {t("vs baseline", "बनाम बेसलाइन")} #{r.baselineRank} · {r.reason} {r.underReview ? <span className="text-[#a86700]">{t("Flags routed to human review; score unchanged.", "फ्लैग मानव समीक्षा में गए; स्कोर नहीं बदला।")}</span> : null}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <h3 className="font-display text-base font-700">{t("Audit (SHA-256 hash-chained)", "ऑडिट (SHA-256 हैश-चेन)")}</h3>
            <div className="mt-2 space-y-1.5">
              {audit.slice(-4).reverse().map(a => (
                <div key={a.seq} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-code text-[#5f6672]">{a.action}</span>
                  <span className="font-code text-[#9aa1ab]">{a.hash.slice(0, 18)}…</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-[#7a828f]">{t("Lock and reveal actions are appended; identity stays masked until reveal.", "लॉक और रिवील क्रियाएँ जुड़ती हैं; रिवील तक पहचान छिपी रहती है।")}</p>
          </div>
        </div>
      </div>
    </Shell>
  );
}
