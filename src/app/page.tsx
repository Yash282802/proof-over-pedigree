"use client";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";
import { ArrowRight, EyeOff, TestTube2, IdCard, Scale } from "lucide-react";

export default function Home() {
  const { m, t, shortlist, baseline, changeRate, role } = useApp();
  const blindTop = shortlist.filter(r => r.shortlisted).map(r => r.anonId);
  const baseTop = [...baseline].sort((a, b) => b.score - a.score).slice(0, 2).map(r => r.anonId);

  return (
    <Shell
      title={m("welcome")}
      subtitle={m("welcomeBody")}
      aside={<Link href={role === "company" ? "/company" : "/applicant"} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1f5eff] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#184fd6]">{role === "company" ? t("Company dashboard", "कंपनी डैशबोर्ड") : t("Applicant dashboard", "आवेदक डैशबोर्ड")} <ArrowRight size={16}/></Link>}
    >
      <div className="grid gap-4 md:grid-cols-4">
        {[
          { icon: EyeOff, title: "BlindHire", body: t("Identity and college are separated from evaluation. Reviewers see anon IDs, not names.", "पहचान और कॉलेज मूल्यांकन से अलग रहते हैं। समीक्षक नाम नहीं, anon IDs देखते हैं।") },
          { icon: TestTube2, title: "ProofChain", body: t("Tests, follow-ups, evidence, and a SHA-256 hash chain behind every score.", "टेस्ट, फॉलो-अप, सबूत और हर स्कोर के पीछे SHA-256 हैश चेन।") },
          { icon: IdCard, title: "SkillPassport", body: t("A signed, verifiable record of what was assessed — without pedigree fields.", "क्या मूल्यांकन हुआ, उसका हस्ताक्षरित सत्यापन — बिना pedigree फ़ील्ड के।") },
          { icon: Scale, title: t("Blind vs baseline", "ब्लाइंड बनाम बेसलाइन"), body: t("Same candidates, two lists. The difference is recomputed from seed data on every load.", "वही उम्मीदवार, दो सूचियाँ। हर लोड पर अंतर सीड डेटा से दोबारा निकाला जाता है।") },
        ].map(c => (
          <div key={c.title} className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef3ff] text-[#1f5eff]"><c.icon size={20} aria-hidden="true" /></div>
            <h2 className="font-display text-lg font-700">{c.title}</h2>
            <p className="mt-2 text-sm leading-6 text-[#5f6672]">{c.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {(["applicant", "company", "evaluator", "reviewer", "admin"] as const).map(r => (
          <Link key={r} href={r === "applicant" ? "/applicant" : r === "company" ? "/company" : r === "evaluator" ? "/evaluator" : r === "reviewer" ? "/review" : "/admin"} className="inline-flex min-h-11 items-center rounded-lg border border-[#d7dbe2] bg-white px-4 py-2 text-sm font-semibold text-[#5f6672] hover:bg-[#f6f7f9]">{m(r === "applicant" ? "applicant" : r === "company" ? "company" : r === "evaluator" ? "evaluator" : r === "reviewer" ? "reviewer" : "admin")}</Link>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-700">{t("Live demo result (computed)", "लाइव डेमो परिणाम (कैल्कुलेटेड)")}</h2>
            <span className="rounded-full bg-[#edf8f2] px-2.5 py-1 text-xs font-semibold text-[#1a8a5c]">{t("computed, not hardcoded", "हार्डकोडेड नहीं")}</span>
          </div>
          <p className="mt-2 text-sm text-[#5f6672]">{t("Blind shortlist:", "ब्लाइंड शॉर्टलिस्ट:")} <span className="font-code font-semibold">{blindTop.join(", ")}</span> · {t("Baseline shortlist:", "बेसलाइन शॉर्टलिस्ट:")} <span className="font-code font-semibold">{baseTop.join(", ")}</span> · {t("Changed:", "बदले:")} {changeRate.changed}/{changeRate.total}</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-[#e3e6eb] text-left text-[#5f6672]">
                <th className="py-2 pr-3 font-medium">{t("Anon ID", "Anon ID")}</th><th className="py-2 pr-3 font-medium">{m("blindShortlist")}</th><th className="py-2 pr-3 font-medium">{m("baselineShortlist")}</th><th className="py-2 pr-3 font-medium">{t("Baseline", "बेसलाइन")}</th><th className="py-2 font-medium">{m("rankDelta")}</th>
              </tr></thead>
              <tbody>
                {shortlist.map(r => {
                  const base = baseline.find(b => b.anonId === r.anonId)?.score ?? 0;
                  return (
                    <tr key={r.anonId} className="border-b border-[#f0f2f5]">
                      <td className="py-2.5 pr-3 font-code font-medium">{r.anonId}</td>
                      <td className="py-2.5 pr-3 font-semibold">#{r.rank} · {r.total.toFixed(1)}</td>
                      <td className="py-2.5 pr-3 text-[#5f6672]">#{r.baselineRank} · {base.toFixed(1)}</td>
                      <td className="py-2.5 pr-3 text-[#5f6672]">{r.delta > 0 ? `+${r.delta}` : r.delta}</td>
                      <td className="py-2.5 text-xs text-[#7a828f]">{r.underReview ? m("underReview") : r.shortlisted ? t("Shortlisted", "शॉर्टलिस्टेड") : m("excludedNote")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[#e3e6eb] bg-white p-5">
          <h2 className="font-display text-lg font-700">{t("Demo flow", "डेमो फ्लो")}</h2>
          <ol className="mt-3 space-y-3 text-sm text-[#3f4650]">
            {[
              t("Register, upload a résumé, and record consent.", "पंजीकरण करें, रेज़्यूमे अपलोड करें और सहमति दर्ज करें।"),
              t("Employer freezes the rubric and publishes a work sample.", "कंपनी रूब्रिक लॉक कर कार्य नमूना प्रकाशित करती है।"),
              t("Candidate solves the task; public tests run in the browser, hidden tests are simulated.", "आवेदक कार्य हल करता है; पब्लिक टेस्ट ब्राउज़र में, हिडन सिमुलेटेड।"),
              t("Evaluator sees an anonymised DTO with evidence, no identity fields.", "मूल्यांकनकर्ता बिना पहचान के केवल सबूत के साथ DTO देखता है।"),
              t("Reviewer decides on flags; every action is hash-chained.", "समीक्षक फ्लैग पर निर्णय देता है; हर कार्रवाई हैश-चेन में जाती है।"),
              t("Employer compares lists, locks, reveals, then verifies the SkillPassport.", "कंपनी सूचियाँ तुलना करती है, लॉक, रिवील, फिर पासपोर्ट सत्यापित करती है।"),
            ].map((s, i) => <li key={i} className="flex gap-3"><span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[11px] font-semibold text-[#1f5eff]">{i + 1}</span><span>{s}</span></li>)}
          </ol>
          <div className="mt-5 rounded-xl bg-[#f6f7f9] p-4 text-xs text-[#5f6672]">
            <div className="flex items-center gap-2 font-semibold text-[#14161a]"><Scale size={14} className="text-[#1a8a5c]"/> {t("Fairness note", "निष्पक्षता नोट")}</div>
            <p className="mt-1 leading-5">{m("flagIndicator")} {t("Blind evaluation reduces one bias channel; it does not eliminate bias.", "ब्लाइंड मूल्यांकन एक bias चैनल कम करता है; bias खत्म नहीं करता।")}</p>
          </div>
        </div>
      </div>
    </Shell>
  );
}
