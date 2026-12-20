"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/lib/store";
import type { MessageKey } from "@/lib/i18n";
import type { PortalRole } from "@/lib/types";
import { ShieldCheck, Languages, Wifi, WifiOff } from "lucide-react";

const navByRole: Record<PortalRole, { href: string; label: MessageKey }[]> = {
  applicant: [
    { href: "/", label: "home" },
    { href: "/register", label: "register" },
    { href: "/profile", label: "profile" },
    { href: "/workspace", label: "workspace" },
    { href: "/candidate", label: "result" },
    { href: "/passport", label: "passport" },
  ],
  company: [
    { href: "/", label: "home" },
    { href: "/company", label: "dashboard" },
    { href: "/jobs", label: "jobs" },
    { href: "/employer/shortlist", label: "shortlist" },
    { href: "/review", label: "review" },
    { href: "/audit", label: "audit" },
  ],
  evaluator: [
    { href: "/", label: "home" },
    { href: "/evaluator", label: "evaluations" },
    { href: "/compare", label: "compare" },
  ],
  reviewer: [
    { href: "/", label: "home" },
    { href: "/review", label: "reviewerQueue" },
    { href: "/audit", label: "audit" },
  ],
  admin: [
    { href: "/", label: "home" },
    { href: "/admin", label: "admin" },
    { href: "/audit", label: "audit" },
  ],
};

const roleOrder: PortalRole[] = ["applicant", "company", "evaluator", "reviewer", "admin"];

export function Shell({ children, title, subtitle, aside }: { children: React.ReactNode; title: string; subtitle?: string; aside?: React.ReactNode }) {
  const path = usePathname();
  const { lang, setLang, lowData, setLowData, online, role, setRole, m, t } = useApp();
  const nav = navByRole[role];
  const roleName = (r: PortalRole) => m(r === "applicant" ? "applicant" : r === "company" ? "company" : r === "evaluator" ? "evaluator" : r === "reviewer" ? "reviewer" : "admin");

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-[#14161a]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow">{t("Skip to content", "सामग्री पर जाएँ")}</a>
      <header className="sticky top-0 z-20 border-b border-[#e3e6eb] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <Link href="/" className="flex min-h-11 items-center gap-2 rounded-md font-display text-lg font-700 tracking-tight">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#1f5eff] text-white"><ShieldCheck size={18} aria-hidden="true" /></span>
            <span>{m("appName")}</span>
          </Link>
          <span className="ml-2 rounded-full border border-[#d7dbe2] bg-[#f6f7f9] px-2.5 py-1 text-[11px] font-medium text-[#5f6672]">{m("simulatedData")}</span>
          <nav aria-label={t("Role navigation", "भूमिका नेविगेशन")} className="ml-auto hidden items-center gap-1 md:flex">
            {nav.map(n => {
              const active = path === n.href || path.startsWith(`${n.href}/`);
              return <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={`min-h-11 rounded-md px-3 py-2 text-sm ${active ? "bg-[#eef3ff] text-[#163ea8] font-semibold" : "text-[#5f6672] hover:bg-[#f6f7f9]"}`}>{m(n.label)}</Link>;
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2 md:ml-4">
            <label className="hidden md:block">
              <span className="sr-only">{t("Portal role", "पोर्टल भूमिका")}</span>
              <select value={role} onChange={e => setRole(e.target.value as PortalRole)} className="min-h-11 rounded-md border border-[#d7dbe2] bg-white px-2 text-xs text-[#5f6672]">
                {roleOrder.map(r => <option key={r} value={r}>{roleName(r)}</option>)}
              </select>
            </label>
            <button onClick={() => setLowData(!lowData)} aria-pressed={lowData} aria-label={m("lowData")} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[#d7dbe2] px-2.5 py-1.5 text-xs text-[#5f6672] hover:bg-[#f6f7f9]">
              {lowData ? <WifiOff size={14} aria-hidden="true" /> : <Wifi size={14} aria-hidden="true" />}<span className="hidden sm:inline">{m("lowData")}</span>
            </button>
            <button onClick={() => setLang(lang === "en" ? "hi" : "en")} aria-label={lang === "en" ? "हिंदी" : "English"} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[#d7dbe2] px-2.5 py-1.5 text-xs text-[#5f6672] hover:bg-[#f6f7f9]">
              <Languages size={14} aria-hidden="true" /><span>{lang === "en" ? "हिंदी" : "English"}</span>
            </button>
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto border-t border-[#eef0f3] px-4 py-2 md:hidden">
          <label className="mr-1 shrink-0">
            <span className="sr-only">{t("Portal role", "पोर्टल भूमिका")}</span>
            <select value={role} onChange={e => setRole(e.target.value as PortalRole)} className="min-h-11 rounded-md border border-[#d7dbe2] bg-white px-2 text-xs text-[#5f6672]">
              {roleOrder.map(r => <option key={r} value={r}>{roleName(r)}</option>)}
            </select>
          </label>
          {nav.map(n => {
            const active = path === n.href || path.startsWith(`${n.href}/`);
            return <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={`min-h-11 whitespace-nowrap rounded-md px-3 py-1.5 text-xs ${active ? "bg-[#eef3ff] text-[#163ea8] font-semibold" : "text-[#5f6672]"}`}>{m(n.label)}</Link>;
          })}
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-700 tracking-tight text-[#14161a]">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-[#5f6672]">{subtitle}</p>}
          </div>
          {aside}
        </div>
        <div aria-live="polite" className="sr-only">{online ? m("online") : m("offline")}</div>
        {children}
      </main>
      <footer className="border-t border-[#e3e6eb] px-4 py-4 text-center text-xs text-[#7a828f]">{m("allDataSynthetic")}</footer>
    </div>
  );
}
