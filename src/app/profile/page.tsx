"use client";

import { useState, useEffect, FormEvent, useRef } from "react";
import Link from "next/link";

type GameInfo = { igdbId: number; name: string; coverUrl: string | null };
type LibraryItem = {
  id: string;
  status: string;
  hours: number | null;
  rating: number | null;
  review: string | null;
  game: GameInfo;
};
type User = {
  name: string | null;
  email: string;
  image: string | null;
  banner: string | null;
  bio: string | null;
  favoriteGenre: string | null;
  library: LibraryItem[];
};

// ✅ دالة ضغط الصورة وتحويلها لـ Base64 (لرفعها من الجهاز)
function compressImage(file: File, maxDim: number, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width >= height && width > maxDim) {
          height = (height * maxDim) / width;
          width = maxDim;
        } else if (height > width && height > maxDim) {
          width = (width * maxDim) / height;
          height = maxDim;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas error"));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ProfilePage() {
  const [mode, setMode] = useState<"view" | "edit">("edit");
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    email: "",
    name: "",
    image: "",
    banner: "",
    bio: "",
    favoriteGenre: "",
  });

  useEffect(() => {
    const savedEmail = localStorage.getItem("arcade_user_email");
    if (savedEmail) {
      setFormData((f) => ({ ...f, email: savedEmail }));
      fetchProfile(savedEmail);
    } else {
      setLoading(false);
    }
  }, []);

  async function fetchProfile(email: string) {
    try {
      const res = await fetch(`/api/profile?email=${encodeURIComponent(email)}`);
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        setFormData({
          email: data.user.email,
          name: data.user.name ?? "",
          image: data.user.image ?? "",
          banner: data.user.banner ?? "",
          bio: data.user.bio ?? "",
          favoriteGenre: data.user.favoriteGenre ?? "",
        });
        setMode("view");
      } else {
        setMode("edit");
      }
    } catch {
      setMode("edit");
    } finally {
      setLoading(false);
    }
  }

  // ✅ رفع صورة من الجهاز
  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>, field: "image" | "banner") {
  const file = e.target.files?.[0];
  if (!file) return;

  try {
    setMessage("⏳ جاري رفع الصورة...");
    
    // تحويل الملف إلى base64
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      
      // استدعاء API الرفع الجديد
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });
      
      const data = await res.json();
      
      if (data.url) {
        // تحديث الحالة بالرابط الجديد
        setFormData((f) => ({ ...f, [field]: data.url }));
        setMessage("✅ تم رفع الصورة بنجاح!");
        
        // حفظ الرابط في قاعدة البيانات فوراً
        await saveProfile(new Event("submit") as any); 
      } else {
        setMessage("❌ فشل رفع الصورة");
      }
    };
    reader.readAsDataURL(file);
  } catch (error) {
    console.error(error);
    setMessage("❌ خطأ في الاتصال");
  }
}

async function saveProfile(e: React.FormEvent) {
  e.preventDefault();
  setSaving(true);
  setMessage("");

  try {
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: formData.email,
        name: formData.name,
        image: formData.image, // رابط الصورة الجديد من ImgBB
        banner: formData.banner, // رابط البنر الجديد
        bio: formData.bio,
        favoriteGenre: formData.favoriteGenre,
      }),
    });

    const data = await res.json();
    if (data.success) {
      setUser(data.user);
      setMessage("✅ تم حفظ بياناتك وصورك بنجاح!");
      setTimeout(() => setMode("view"), 1500);
    } else {
      setMessage("❌ " + (data.error || "فشل الحفظ"));
    }
  } catch (error) {
    console.error(error);
    setMessage("❌ فشل الاتصال بالخادم");
  } finally {
    setSaving(false);
  }
}
      const data = await res.json();
      if (data.success) {
        localStorage.setItem("arcade_user_email", formData.email);
        setUser(data.user);
        setMessage("✅ تم الحفظ!");
        setTimeout(() => {
          setMode("view");
          setMessage("");
        }, 1200);
      } else {
        setMessage("❌ " + (data.error || "فشل الحفظ"));
      }
    } catch {
      setMessage("❌ فشل الاتصال بالخادم.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[var(--color-text-secondary)]">
        جاري التحميل...
      </div>
    );
  }

  // ============ وضع العرض ============
  if (mode === "view" && user) {
    const lib = user.library ?? [];

    // ✅ حسابات فعلية من البيانات
    const ratings = lib.filter((i) => i.rating && i.rating > 0).map((i) => i.rating!);
    const avgRating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
    const totalHours = lib.reduce((sum, i) => sum + (i.hours || 0), 0);
    const completedCount = lib.filter((i) => i.status === "completed").length;
    const playingCount = lib.filter((i) => i.status === "playing").length;
    const backlogCount = lib.filter((i) => i.status === "backlog").length;
    const droppedCount = lib.filter((i) => i.status === "dropped").length;

    // ✅ فلترة حسب التبويب
    const filtered =
      activeTab === "all" ? lib : lib.filter((i) => i.status === activeTab);

    const displayName = user.name || "مستخدم";
    const displayImage =
      user.image ||
      `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.email)}`;
    const displayBanner =
      user.banner ||
      "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?q=80&w=2000&auto=format&fit=crop";

    const tabs = [
      { key: "all", label: "الكل", count: lib.length },
      { key: "completed", label: "مكتملة", count: completedCount },
      { key: "playing", label: "قيد اللعب", count: playingCount },
      { key: "backlog", label: "قائمة الانتظار", count: backlogCount },
      { key: "dropped", label: "متروكة", count: droppedCount },
    ];

    return (
      <main className="min-h-screen bg-[var(--color-bg-primary)] pb-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
          <Link href="/" className="text-[var(--color-text-secondary)] hover:text-white text-sm flex items-center gap-2 transition-colors">
            ← العودة للرئيسية
          </Link>
        </div>

        {/* البانر */}
        <div className="relative w-full h-48 sm:h-64 md:h-80 bg-[var(--color-bg-secondary)] overflow-hidden">
          <img src={displayBanner} alt="Banner" className="w-full h-full object-cover opacity-80" />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-bg-primary)] via-transparent to-transparent" />
        </div>

        {/* الترويسة */}
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-6 -mt-16 sm:-mt-20 mb-8">
            <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full border-4 border-[var(--color-bg-primary)] overflow-hidden bg-[var(--color-bg-secondary)] shadow-xl">
              <img src={displayImage} alt={displayName} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 mb-2 text-right w-full">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-white">{displayName}</h1>
                  <p className="text-[var(--color-text-secondary)] font-medium text-sm">{user.email}</p>
                </div>
                {avgRating && (
                  <div className="flex items-center gap-1.5 bg-[#fbbf24]/15 text-[#fbbf24] px-3 py-1.5 rounded-full text-sm font-bold border border-[#fbbf24]/30">
                    <span>{avgRating.toFixed(1)}</span>
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                  </div>
                )}
              </div>
              <p className="text-[var(--color-text-secondary)] mt-3 max-w-2xl leading-relaxed text-sm sm:text-base">
                {user.bio || "لم تتم إضافة نبذة بعد."}
              </p>
              <button onClick={() => setMode("edit")} className="inline-block mt-4 text-xs text-[var(--color-accent)] hover:underline">
                ✏️ تعديل بيانات الحساب
              </button>
            </div>
          </div>

          {/* ✅ إحصائيات فعلية */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
            <div className="flex flex-col items-center justify-center p-4 bg-[var(--color-bg-secondary)] rounded-xl border border-[var(--color-border)]">
              <span className="text-2xl font-bold text-white">{completedCount}</span>
              <span className="text-xs text-[var(--color-text-secondary)] mt-1">مكتملة</span>
            </div>
            <div className="flex flex-col items-center justify-center p-4 bg-[var(--color-bg-secondary)] rounded-xl border border-[var(--color-border)]">
              <span className="text-2xl font-bold text-white">{totalHours}h</span>
              <span className="text-xs text-[var(--color-text-secondary)] mt-1">إجمالي الساعات</span>
            </div>
            <div className="flex flex-col items-center justify-center p-4 bg-[var(--color-bg-secondary)] rounded-xl border border-[var(--color-border)]">
              <span className="text-2xl font-bold text-white">{user.favoriteGenre || "—"}</span>
              <span className="text-xs text-[var(--color-text-secondary)] mt-1">النوع المفضل</span>
            </div>
            <div className="flex flex-col items-center justify-center p-4 bg-[var(--color-bg-secondary)] rounded-xl border border-[var(--color-border)]">
              <span className="text-2xl font-bold text-[#fbbf24]">{avgRating ? avgRating.toFixed(1) : "—"}</span>
              <span className="text-xs text-[var(--color-text-secondary)] mt-1">متوسط التقييم</span>
            </div>
          </div>

          {/* ✅ تبويبات تفاعلية */}
          <div className="border-b border-[var(--color-border)] mb-8 overflow-x-auto">
            <nav className="flex gap-6 min-w-max">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`pb-4 text-sm font-bold transition-colors relative whitespace-nowrap ${
                    activeTab === tab.key ? "text-white" : "text-[var(--color-text-secondary)] hover:text-white"
                  }`}
                >
                  {tab.label} <span className="opacity-60">({tab.count})</span>
                  {activeTab === tab.key && <div className="absolute bottom-0 right-0 w-full h-0.5 bg-[var(--color-accent)]" />}
                </button>
              ))}
            </nav>
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-16 text-[var(--color-text-secondary)] bg-[var(--color-bg-secondary)]/30 rounded-2xl border border-dashed border-[var(--color-border)]">
              <p className="text-lg">لا توجد ألعاب في هذا القسم.</p>
              <Link href="/" className="inline-block mt-2 text-sm text-[var(--color-accent)] hover:underline">
                ابدأ البحث وأضف ألعابك 🎮
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
              {filtered.map((item) => (
                <Link key={item.id} href={`/games/${item.game.igdbId}`} className="group">
                  <div className="aspect-[3/4] rounded-lg overflow-hidden bg-[var(--color-bg-secondary)] border border-[var(--color-border)] group-hover:border-[var(--color-accent)] transition-colors">
                    {item.game.coverUrl ? (
                      <img src={item.game.coverUrl} alt={item.game.name} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[var(--color-text-secondary)] p-2 text-center">{item.game.name}</div>
                    )}
                  </div>
                  <p className="text-sm text-white mt-2 line-clamp-1 group-hover:text-[var(--color-accent)] transition-colors">{item.game.name}</p>
                  <div className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] mt-1">
                    {item.rating && <span className="text-[#fbbf24]">★ {item.rating.toFixed(1)}</span>}
                    {item.hours ? <span>⏱️ {item.hours}h</span> : null}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    );
  }

  // ============ وضع التعديل ============
  return (
    <main className="min-h-screen bg-[var(--color-bg-primary)] py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex justify-between items-center mb-2">
          <Link href="/" className="text-[var(--color-text-secondary)] hover:text-white text-sm">← الرئيسية</Link>
          {user && <button onClick={() => setMode("view")} className="text-[var(--color-accent)] text-sm hover:underline">عرض الحساب</button>}
        </div>
        <h1 className="text-3xl font-bold text-white mb-2 text-right">إعدادات الحساب</h1>
        <p className="text-[var(--color-text-secondary)] mb-8 text-right">خصّص ملفك وارفع صورك من جهازك.</p>

        {message && (
          <div className={`p-4 rounded-lg mb-6 text-right font-medium ${message.includes("✅") ? "bg-green-900/30 text-green-400 border border-green-800" : "bg-red-900/30 text-red-400 border border-red-800"}`}>
            {message}
          </div>
        )}

        <form onSubmit={saveProfile} className="space-y-6 text-right">
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">البريد الإلكتروني (معرف الحساب)</label>
            <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-lg px-4 py-3 text-white outline-none focus:border-[var(--color-accent)]" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">الاسم المعروض</label>
            <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-lg px-4 py-3 text-white outline-none focus:border-[var(--color-accent)]" />
          </div>

          {/* ✅ رفع البنر من الجهاز */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">صورة البنر (من جهازك)</label>
            <div
              onClick={() => bannerInputRef.current?.click()}
              className="relative w-full h-40 rounded-xl overflow-hidden border-2 border-dashed border-[var(--color-border)] hover:border-[var(--color-accent)] cursor-pointer bg-[var(--color-bg-secondary)] transition-colors"
            >
              {formData.banner ? (
                <img src={formData.banner} alt="Banner preview" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[var(--color-text-secondary)] text-sm">📷 اضغط لاختيار صورة البنر</div>
              )}
            </div>
            <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, "banner")} />
          </div>

          {/* ✅ رفع صورة البروفايل من الجهاز */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">صورة البروفايل (من جهازك)</label>
            <div className="flex items-center gap-4">
              <div
                onClick={() => avatarInputRef.current?.click()}
                className="w-24 h-24 rounded-full overflow-hidden border-2 border-dashed border-[var(--color-border)] hover:border-[var(--color-accent)] cursor-pointer bg-[var(--color-bg-secondary)] transition-colors flex-shrink-0"
              >
                {formData.image ? (
                  <img src={formData.image} alt="Avatar preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[var(--color-text-secondary)] text-xs">📷</div>
                )}
              </div>
              <span className="text-xs text-[var(--color-text-secondary)]">دائري — اضغط لاختيار صورة</span>
            </div>
            <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, "image")} />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">النبذة التعريفية</label>
            <textarea value={formData.bio} onChange={(e) => setFormData({ ...formData, bio: e.target.value })} rows={3} className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-lg px-4 py-3 text-white outline-none focus:border-[var(--color-accent)]" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">النوع المفضل</label>
            <input type="text" value={formData.favoriteGenre} onChange={(e) => setFormData({ ...formData, favoriteGenre: e.target.value })} placeholder="مثال: RPG, Sci-Fi" className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-lg px-4 py-3 text-white outline-none focus:border-[var(--color-accent)]" />
          </div>
          <button type="submit" disabled={saving} className="w-full bg-white text-black font-bold py-3.5 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50">
            {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
          </button>
        </form>
      </div>
    </main>
  );
}