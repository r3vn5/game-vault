"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { authClient } from "@/lib/auth/client";

type Mode = "signin" | "signup" | "verify" | "forgot" | "reset";

// Show a readable reason and keep the provider's code so failures can be diagnosed.
function explain(error: { message?: string; code?: string; status?: number }, fallback: string) {
  const raw = `${error.code ?? ""} ${error.message ?? ""}`;
  const text = /already.?exists|already registered/i.test(raw) ? "هذا البريد مسجّل من قبل. سجّل الدخول أو استعد كلمة المرور."
    : /origin/i.test(raw) ? "رابط الموقع هذا غير مضاف إلى النطاقات الموثوقة في Neon Auth."
    : /password/i.test(raw) && /short|weak|long|compromised/i.test(raw) ? "كلمة المرور ضعيفة أو غير مقبولة."
    : error.status === 429 ? "محاولات كثيرة. انتظر قليلاً."
    : fallback;
  return `${text} (${error.status ?? "?"} ${error.code || error.message || "unknown"})`;
}

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(searchParams.get("verified") === "1" ? "تم تأكيد بريدك الإلكتروني. سجّل الدخول للمتابعة." : "");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      if (mode === "signup") {
        const result = await authClient.signUp.email({ name: name.trim(), email: email.trim().toLowerCase(), password });
        if (result.error) throw new Error(explain(result.error, "تعذر إنشاء الحساب"));
        // With email verification off, sign-up already returns a session and no code is sent.
        if (result.data?.token) { router.replace("/profile"); router.refresh(); return; }
        setMode("verify");
        setNotice("أرسلنا رمز تأكيد إلى بريدك الإلكتروني. أدخل الرمز لإكمال التسجيل.");
      } else if (mode === "signin") {
        const result = await authClient.signIn.email({ email: email.trim().toLowerCase(), password });
        if (result.error) {
          if (result.error.status === 403 || /verif/i.test(result.error.message || "")) {
            setMode("verify");
            setError("لازم تأكد بريدك الإلكتروني قبل تسجيل الدخول. اطلب رمزاً جديداً إذا لم يصلك.");
            return;
          }
          throw new Error(result.error.message || "بيانات الدخول غير صحيحة");
        }
        router.replace("/profile"); router.refresh();
      } else if (mode === "verify") {
        const result = await authClient.emailOtp.verifyEmail({ email: email.trim().toLowerCase(), otp: otp.trim() });
        if (result.error) throw new Error(result.error.message || "رمز التأكيد غير صحيح أو منتهي");
        setNotice("تم تأكيد البريد الإلكتروني بنجاح.");
        router.replace("/profile"); router.refresh();
      } else if (mode === "forgot") {
        const result = await authClient.forgetPassword.emailOtp({ email: email.trim().toLowerCase() });
        if (result.error) throw new Error(result.error.message || "تعذر إرسال رمز الاستعادة");
        setMode("reset");
        setNotice("إذا كان البريد مرتبطاً بحساب، سيصلك رمز استعادة. تحقق من بريدك.");
      } else if (mode === "reset") {
        const result = await authClient.emailOtp.resetPassword({ email: email.trim().toLowerCase(), otp: otp.trim(), password });
        if (result.error) throw new Error(result.error.message || "تعذر تغيير كلمة المرور");
        setMode("signin"); setOtp(""); setPassword("");
        setNotice("تم تغيير كلمة المرور. سجّل الدخول بكلمتك الجديدة.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ، حاول مرة أخرى");
    } finally { setBusy(false); }
  }

  async function resendCode() {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({ email: email.trim().toLowerCase(), type: "email-verification" });
      if (result.error) throw new Error(result.error.message || "تعذر إرسال الرمز");
      setNotice("تم طلب رمز جديد. تحقق من بريدك الوارد ومجلد الرسائل غير المرغوب بها.");
    } catch (err) { setError(err instanceof Error ? err.message : "تعذر إرسال الرمز"); }
    finally { setBusy(false); }
  }

  const title = mode === "signup" ? "أنشئ حسابك" : mode === "verify" ? "تأكيد البريد الإلكتروني" : mode === "forgot" ? "استعادة كلمة المرور" : mode === "reset" ? "اختر كلمة مرور جديدة" : "مرحباً بعودتك";
  const needsPassword = mode === "signin" || mode === "signup" || mode === "reset";
  const needsOtp = mode === "verify" || mode === "reset";

  return <main className="ks-auth-screen min-h-screen flex items-center justify-center bg-[var(--color-bg-primary)] px-4 py-12">
    <section className="ks-auth-panel w-full max-w-md bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-2xl p-7">
      <Link href="/" className="text-sm text-[var(--color-text-secondary)]">← الرئيسية</Link>
      <h1 className="text-3xl font-bold text-white mt-7 mb-2">{title}</h1>
      <p className="text-sm text-[var(--color-text-secondary)] mb-7">حسابك يحفظ مكتبتك وتقييماتك وأصدقاءك على كشكول.</p>
      <form onSubmit={submit} className="space-y-4">
        {mode === "signup" && <label className="block text-sm text-white">الاسم المعروض<input value={name} onChange={(event) => setName(event.target.value)} required maxLength={60} className="mt-2 w-full rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-4 py-3" /></label>}
        <label className="block text-sm text-white">البريد الإلكتروني<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={mode === "verify" || mode === "reset"} className="mt-2 w-full rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-4 py-3 disabled:opacity-70" /></label>
        {needsOtp && <label className="block text-sm text-white">رمز التأكيد<input inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 8))} required minLength={6} maxLength={8} className="mt-2 w-full rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-4 py-3 tracking-[0.3em]" placeholder="000000" /></label>}
        {needsPassword && <label className="block text-sm text-white">{mode === "reset" ? "كلمة المرور الجديدة" : "كلمة المرور"}<input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} className="mt-2 w-full rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-4 py-3" /></label>}
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        {notice && <p role="status" className="text-sm text-[var(--color-accent)]">{notice}</p>}
        <button disabled={busy} className="w-full bg-white text-black font-bold rounded-lg py-3 disabled:opacity-50">{busy ? "لحظة..." : mode === "signin" ? "تسجيل الدخول" : mode === "signup" ? "إنشاء الحساب" : mode === "verify" ? "تأكيد البريد" : mode === "forgot" ? "إرسال رمز الاستعادة" : "تغيير كلمة المرور"}</button>
      </form>

      {mode === "verify" && <button type="button" onClick={resendCode} disabled={busy || !email} className="w-full mt-4 text-sm text-[var(--color-accent)] disabled:opacity-50">إعادة إرسال رمز التأكيد</button>}
      {mode === "signin" && <button type="button" onClick={() => { setMode("forgot"); setError(""); setNotice(""); }} className="w-full mt-4 text-sm text-[var(--color-text-secondary)]">نسيت كلمة المرور؟</button>}
      {mode === "forgot" && <button type="button" onClick={() => { setMode("signin"); setError(""); setNotice(""); }} className="w-full mt-4 text-sm text-[var(--color-text-secondary)]">العودة لتسجيل الدخول</button>}
      {(mode === "signin" || mode === "signup") && <button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setNotice(""); }} className="w-full mt-5 text-sm text-[var(--color-accent)]">{mode === "signin" ? "ما عندك حساب؟ أنشئ حساباً" : "عندك حساب؟ سجّل الدخول"}</button>}
    </section>
  </main>;
}


export default function AuthPage() {
  return (
    <Suspense fallback={<main className="min-h-screen flex items-center justify-center bg-[var(--color-bg-primary)] px-4"><p className="text-[var(--color-text-secondary)]">جاري تحميل صفحة الحساب...</p></main>}>
      <AuthForm />
    </Suspense>
  );
}
