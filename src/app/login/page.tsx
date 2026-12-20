"use client";
import { useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { useApp } from "@/lib/store";

export default function LoginPage() {
  const { t, m, login } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    const ok = await login(email, password);
    setBusy(false);
    if (!ok) setError(t("Invalid credentials or unavailable demo auth service.", "अमान्य क्रेडेंशियल या डेमो ऑथ सेवा उपलब्ध नहीं।"));
  };

  return (
    <Shell title={m("login")} subtitle={t("Sign in to the demo. Accounts are simulated and stored only for this session.", "डेमो में साइन इन करें। खाते सिमुलेटेड हैं और केवल इस सेशन में रहते हैं।")}>
      <div className="mx-auto max-w-md rounded-2xl border border-[#e3e6eb] bg-white p-6">
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold" htmlFor="login-email">{m("email")}<input id="login-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" /></label>
          <label className="block text-sm font-semibold" htmlFor="login-password">{m("password")}<input id="login-password" type="password" required value={password} onChange={e => setPassword(e.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-[#e3e6eb] p-3 text-sm outline-none focus:border-[#8fb0ff]" /></label>
          {error && <p role="alert" className="rounded-lg bg-[#fff3f1] p-3 text-sm text-[#b42318]">{error}</p>}
          <button type="submit" disabled={busy} className="min-h-11 w-full rounded-lg bg-[#1f5eff] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? t("Signing in...", "साइन इन हो रहा...") : m("login")}</button>
        </form>
        <p className="mt-4 text-sm text-[#5f6672]">{t("No account?", "खाता नहीं है?")} <Link href="/register" className="font-semibold text-[#1f5eff] hover:underline">{m("register")}</Link></p>
        <p className="mt-3 text-xs text-[#7a828f]">{m("allDataSynthetic")}</p>
      </div>
    </Shell>
  );
}
