"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

type GameInfo = { id: number; name: string; coverUrl: string | null; metacritic: number | null };
type LibraryItem = { id: string; status: string; hours: number | null; rating: number | null; review: string | null; game: GameInfo };
type User = { name: string | null; email: string; image: string | null; banner: string | null; bio: string | null; favoriteGenre: string | null; library: LibraryItem[] };

const statusLabels: Record<string, string> = { completed: "مكتملة", playing: "ألعبها الآن", backlog: "قائمة الانتظار", dropped: "متروكة" };

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [form, setForm] = useState({ name: "", image: "", banner: "", bio: "", favoriteGenre: "" });
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState("all");
  const avatarRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);

  async function load() {
    const response = await fetch("/api/profile");
    const data = await response.json();
    if (response.status === 401) { router.replace("/auth"); return; }
    if (!response.ok) throw new Error(data.error || "تعذر تحميل الملف الشخصي");
    setUser(data.user);
    setForm({ name: data.user.name || "", image: data.user.image || "", banner: data.user.banner || "", bio: data.user.bio || "", favoriteGenre: data.user.favoriteGenre || "" });
  }
  useEffect(() => { load().catch((error) => setMessage(error.message)).finally(() => setLoading(false)); }, []);

  async function upload(file: File | undefined, field: "image" | "banner") {
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    setMessage("جاري رفع الصورة...");
    const response = await fetch("/api/upload", { method: "POST", body });
    const data = await response.json();
    if (!response.ok) { setMessage(data.error || "فشل رفع الصورة"); return; }
    setForm((current) => ({ ...current, [field]: data.url }));
    setMessage("تم رفع الصورة، احفظ التغييرات لتطبيقها على حسابك.");
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true); setMessage("");
    try {
      const response = await fetch("/api/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "فشل الحفظ");
      setUser({ ...data.user, library: user?.library || [] });
      setEditing(false); setMessage("تم تحديث ملفك الشخصي.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "حدث خطأ"); }
    finally { setSaving(false); }
  }
  async function signOut() {
    await authClient.signOut();
    router.replace("/auth");
    router.refresh();
  }

  if (loading) return <main className="profile-loading">جاري تجهيز مكتبتك...</main>;
  if (!user) return <main className="profile-loading"><p>{message || "تعذر تحميل الحساب"}</p><Link href="/auth">تسجيل الدخول</Link></main>;

  const library = user.library || [];
  const completed = library.filter((item) => item.status === "completed").length;
  const hours = library.reduce((sum, item) => sum + (item.hours || 0), 0);
  const ratings = library.map((item) => item.rating).filter((value): value is number => value !== null && value > 0);
  const average = ratings.length ? ratings.reduce((sum, value) => sum + value, 0) / ratings.length : 0;
  const visible = tab === "all" ? library : library.filter((item) => item.status === tab);

  return <main className="profile-page">
    <div className="profile-topbar">
      <Link href="/" className="profile-back">← الرئيسية</Link>
      <div className="profile-top-actions">
        <Link href="/friends">الأصدقاء</Link><Link href="/following">المتابعة</Link><Link href="/messages">الرسائل</Link>
        <button onClick={signOut}>تسجيل الخروج</button>
      </div>
    </div>

    <section className="profile-cover">
      {user.banner ? <img src={user.banner} alt="غلاف الحساب" /> : <div className="profile-cover-placeholder"><span>GAME VAULT</span><strong>YOUR STORY. YOUR GAMES.</strong></div>}
      <div className="profile-cover-shade" />
      <span className="profile-cover-tag">PLAYER PROFILE</span>
    </section>

    <div className="profile-content">
      <section className="profile-identity">
        <img className="profile-avatar" src={user.image || "https://api.dicebear.com/7.x/initials/svg?seed=Player"} alt="" />
        <div className="profile-identity-copy">
          <span className="profile-eyebrow">PLAYER JOURNAL</span>
          <h1>{user.name || "Player"}</h1>
          <p className="profile-email">{user.email}</p>
          <p className="profile-bio">{user.bio || "هذا المكان يحفظ رحلتك مع الألعاب، من أول تجربة إلى آخر إنجاز."}</p>
          {user.favoriteGenre && <span className="profile-favorite">النوع المفضل · {user.favoriteGenre}</span>}
        </div>
        <button className="profile-edit-button" onClick={() => setEditing((value) => !value)}>{editing ? "إغلاق التعديل" : "تعديل الحساب"}</button>
      </section>

      {message && <p className="profile-message" role="status">{message}</p>}

      {editing && <form onSubmit={save} className="profile-edit-panel">
        <div className="profile-edit-heading"><div><span className="profile-eyebrow">PERSONALIZE</span><h2>خصص هويتك</h2></div><span>تظهر هذه التفاصيل في ملفك العام.</span></div>
        <label>اسم اللاعب<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength={60} placeholder="اسمك داخل Game Vault" /></label>
        <div className="profile-image-edit-grid">
          <div><span>غلاف الحساب</span><button type="button" className="profile-banner-picker" onClick={() => bannerRef.current?.click()}>{form.banner ? <img src={form.banner} alt="معاينة الغلاف" /> : <strong>+ اختر صورة عريضة</strong>}</button><input ref={bannerRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(event) => upload(event.target.files?.[0], "banner")} /></div>
          <div><span>الصورة الشخصية</span><button type="button" className="profile-avatar-picker" onClick={() => avatarRef.current?.click()}>{form.image ? <img src={form.image} alt="معاينة الصورة" /> : "اختيار صورة"}</button><input ref={avatarRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(event) => upload(event.target.files?.[0], "image")} /></div>
        </div>
        <label>نبذة عنك<textarea value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} maxLength={500} rows={3} placeholder="شنو الألعاب اللي تحبها؟" /></label>
        <label>النوع المفضل<input value={form.favoriteGenre} onChange={(event) => setForm({ ...form, favoriteGenre: event.target.value })} maxLength={80} placeholder="RPG, Horror, Action..." /></label>
        <div className="profile-edit-footer"><span>{form.bio.length}/500 حرف</span><button type="submit" disabled={saving}>{saving ? "جاري الحفظ..." : "حفظ التغييرات"}</button></div>
      </form>}

      <section className="profile-stats">
        {[{ label: "ألعاب بالمكتبة", value: library.length, icon: "▤" }, { label: "ألعاب مكتملة", value: completed, icon: "✓" }, { label: "ساعات اللعب", value: Math.round(hours).toLocaleString(), icon: "◷" }, { label: "متوسط تقييمك", value: average ? average.toFixed(1) : "—", icon: "✦" }].map((stat) => <div className="profile-stat" key={stat.label}><span>{stat.icon}</span><strong>{stat.value}</strong><small>{stat.label}</small></div>)}
      </section>

      <section className="profile-library">
        <div className="profile-library-heading"><div><span className="profile-eyebrow">YOUR COLLECTION</span><h2>مكتبة الألعاب <small>{library.length}</small></h2></div><Link href="/">+ اكتشف ألعاب</Link></div>
        <div className="profile-tabs">{[{ id: "all", label: "الكل" }, { id: "completed", label: "مكتملة" }, { id: "playing", label: "ألعبها الآن" }, { id: "backlog", label: "لاحقاً" }, { id: "dropped", label: "متروكة" }].map((item) => <button key={item.id} onClick={() => setTab(item.id)} className={tab === item.id ? "active" : ""}>{item.label}</button>)}</div>
        {visible.length === 0 ? <div className="profile-empty"><span>▤</span><h3>مكتبتك تنتظر أول إضافة</h3><p>ابحث عن لعبة، أضفها إلى مكتبتك وابدأ بتوثيق رحلتك.</p><Link href="/">اكتشف الألعاب</Link></div> : <div className="profile-game-grid">{visible.map((item) => <Link href={"/games/" + item.game.id} key={item.id} className="profile-game-card">
          <div className="profile-game-cover">{item.game.coverUrl ? <img src={item.game.coverUrl} alt={item.game.name} loading="lazy" /> : <span>{item.game.name}</span>}{item.rating !== null && <b className="profile-user-score">{item.rating.toFixed(1)}<small>/10</small></b>}{item.game.metacritic !== null && <b className="profile-meta-score">{item.game.metacritic}<small>MC</small></b>}</div>
          <strong>{item.game.name}</strong><small>{statusLabels[item.status] || item.status}</small>
        </Link>)}</div>}
      </section>
    </div>
  </main>;
}
