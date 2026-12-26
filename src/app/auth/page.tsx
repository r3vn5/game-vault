"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = mode === "signup"
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) throw new Error(result.error.message || "تعذر إتمام العملية");
      router.push("/profile");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ، حاول مرة أخرى");
    } finally {
      setBusy(false);
    }
  }

  return <main className="min-h-screen flex items-center justify-center bg-[var(--color-bg-primary)] px-4 py-12">
    <section className="w-full max-w-md bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-2xl p-7">
      <Link href="/" className="text-sm text-[var(--color-text-secondary)]">← الرئيسية</Link>
      <h1 className="text-3xl font-bold text-white mt-7 mb-2">{mode === "signin" ? "مرحباً بعودتك" : "أنشئ حسابك"}</h1>
      <p className="text-sm text-[var(--color-text-secondary)] mb-7">سجّل دخولك إلى Game Vault واحفظ مكتبتك وأصدقاءك.</p>
      <form onSubmit={submit} className="space-y-4">
        {mode === "signup" && <label className="block text-sm text-white">الاسم المعروض<input value={name} onChange={e=>setName(e.target.value)} required maxLength={60} className="mt-2 w-full rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-4 py-3" /></label>}
        <label className="block text-sm text-white">البريد الإلكتروني<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required className="mt-2 w-full rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-4 py-3" /></label>
        <label className="block text-sm text-white">كلمة المرور<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} className="mt-2 w-full rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-4 py-3" /></label>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <button disabled={busy} className="w-full bg-white text-black font-bold rounded-lg py-3 disabled:opacity-50">{busy ? "لحظة..." : mode === "signin" ? "تسجيل الدخول" : "إنشاء الحساب"}</button>
      </form>
      <button onClick={()=>{setMode(mode==="signin"?"signup":"signin");setError("");}} className="w-full mt-5 text-sm text-[var(--color-accent)]">{mode==="signin"?"ما عندك حساب؟ أنشئ حساباً":"عندك حساب؟ سجّل الدخول"}</button>
    </section>
  </main>;
}