"use client";

import { useState, useEffect, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

type GameDetails = {
  id: number;
  name: string;
  summary: string | null;
  description: string | null;
  releaseDate: string | null;
  coverUrl: string | null;
  backgroundImage: string | null;
  rating: number | null;
  metacritic: number | null;
  genres: string[];
  platforms: string[];
  developers: string[];
  publishers: string[];
};

type UserGameEntry = {
  id: string;
  status: string;
  hours: number | null;
  rating: number | null;
  review: string | null;
};

function GameContent() {
  const params = useParams();
  const router = useRouter();
  const gameId = params.id as string;

  const [game, setGame] = useState<GameDetails | null>(null);
  const [userEntry, setUserEntry] = useState<UserGameEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [rating, setRating] = useState<number>(0);
  const [hours, setHours] = useState<number>(0);
  const [review, setReview] = useState<string>("");
  const [status, setStatus] = useState<string>("backlog");

  const userEmail = typeof window !== "undefined" ? localStorage.getItem("arcade_user_email") || "test@example.com" : "test@example.com";

useEffect(() => {
  async function fetchData() {
    try {
      // جلب بيانات اللعبة
      const res = await fetch(`/api/games/${gameId}`);
      
      if (!res.ok) {
        console.error("فشل جلب بيانات اللعبة:", res.status);
        setLoading(false);
        return;
      }
      
      const data = await res.json();
      if (data.game) setGame(data.game);

      // جلب بيانات المستخدم لهذه اللعبة
      const userRes = await fetch(`/api/games/${gameId}/user?email=${encodeURIComponent(userEmail)}`);
      
      if (userRes.ok) {
        const userData = await userRes.json();
        if (userData.entry) {
          setUserEntry(userData.entry);
          setRating(userData.entry.rating || 0);
          setHours(userData.entry.hours || 0);
          setReview(userData.entry.review || "");
          setStatus(userData.entry.status || "backlog");
        }
      }
    } catch (error) {
      console.error("فشل جلب البيانات", error);
    } finally {
      setLoading(false);
    }
  }
  fetchData();
}, [gameId, userEmail]);

  async function saveEntry() {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch(`/api/games/${gameId}/user`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, rating, hours, review, status }),
      });
      const data = await res.json();
      if (data.success) {
        setUserEntry(data.entry);
        setMessage("✅ تم حفظ تقييمك ومراجعتك!");
        setTimeout(() => setMessage(""), 3000);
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

  if (!game) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[var(--color-text-secondary)]">
        اللعبة غير موجودة
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--color-bg-primary)] pb-20">
      {/* البانر */}
      <div className="relative w-full h-64 sm:h-80 md:h-96 bg-[var(--color-bg-secondary)] overflow-hidden">
        {game.coverUrl && (
          <img src={game.coverUrl} alt={game.name} className="w-full h-full object-cover opacity-40 blur-sm scale-110" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-bg-primary)] via-[var(--color-bg-primary)]/70 to-transparent" />
        
        <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-10">
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-end gap-6">
            {game.coverUrl && (
              <div className="w-32 sm:w-48 aspect-[3/4] rounded-lg overflow-hidden border-2 border-[var(--color-bg-primary)] shadow-2xl flex-shrink-0">
                <img src={game.coverUrl} alt={game.name} className="w-full h-full object-cover" />
              </div>
            )}
            <div className="flex-1 text-right mb-2">
              <h1 className="text-3xl sm:text-5xl font-bold text-white mb-3">{game.name}</h1>
              <div className="flex flex-wrap gap-2 text-sm text-[var(--color-text-secondary)]">
                {game.releaseDate && <span>📅 {new Date(game.releaseDate).getUTCFullYear()}</span>}
                {game.genres.length > 0 && <span>🎭 {game.genres.join("، ")}</span>}
                {game.developers.length > 0 && <span>🛠️ {game.developers.join("، ")}</span>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <Link href="/" className="text-[var(--color-text-secondary)] hover:text-white text-sm flex items-center gap-2 transition-colors mb-6">
          ← العودة للرئيسية
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[var(--color-bg-secondary)]/50 rounded-xl p-6 border border-[var(--color-border)]">
              <h2 className="text-xl font-bold text-white mb-3">نظرة عامة</h2>
              <p className="text-[var(--color-text-secondary)] leading-relaxed">
                {game.summary || "لا يوجد وصف متاح لهذه اللعبة."}
              </p>
            </div>

            {game.platforms.length > 0 && (
              <div className="bg-[var(--color-bg-secondary)]/50 rounded-xl p-6 border border-[var(--color-border)]">
                <h2 className="text-xl font-bold text-white mb-3">المنصات</h2>
                <div className="flex flex-wrap gap-2">
                  {game.platforms.map((p) => (
                    <span key={p} className="bg-[var(--color-bg-primary)] px-3 py-1 rounded-lg text-sm text-[var(--color-text-secondary)] border border-[var(--color-border)]">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-[var(--color-bg-secondary)]/50 rounded-xl p-6 border border-[var(--color-border)]">
              <h2 className="text-xl font-bold text-white mb-3">مراجعتك الشخصية</h2>
              {review ? (
                <div className="bg-[var(--color-bg-primary)] rounded-lg p-4 border border-[var(--color-border)]">
                  <p className="text-[var(--color-text-secondary)] leading-relaxed whitespace-pre-wrap">{review}</p>
                  <div className="mt-3 flex items-center gap-3 text-sm">
                    {rating > 0 && (
                      <span className="flex items-center gap-1 text-[#fbbf24] font-bold">
                        {rating.toFixed(1)} ★
                      </span>
                    )}
                    {hours > 0 && <span className="text-[var(--color-text-secondary)]">⏱️ {hours} ساعة</span>}
                  </div>
                </div>
              ) : (
                <p className="text-[var(--color-text-secondary)] text-sm">لم تكتب مراجعة بعد. أضف تقييمك من القسم الجانبي!</p>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-[var(--color-bg-secondary)] rounded-xl p-5 border border-[var(--color-border)] sticky top-4">
              <h3 className="font-bold text-white mb-4 text-right">أضف إلى مكتبتك</h3>
              
              {message && (
                <div className={`p-3 rounded-lg mb-4 text-sm ${message.includes("✅") ? "bg-green-900/30 text-green-400" : "bg-red-900/30 text-red-400"}`}>
                  {message}
                </div>
              )}

              <div className="mb-4">
                <label className="block text-xs text-[var(--color-text-secondary)] mb-2 text-right">الحالة</label>
                <select 
                  value={status} 
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[var(--color-accent)]"
                >
                  <option value="backlog">📋 قائمة الانتظار</option>
                  <option value="playing">🎮 ألعبها الآن</option>
                  <option value="completed">✅ مكتملة</option>
                  <option value="dropped">❌ تركتها</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-xs text-[var(--color-text-secondary)] mb-2 text-right">
                  التقييم ({rating > 0 ? rating.toFixed(1) : "—"} / 10)
                </label>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="0.5"
                  value={rating}
                  onChange={(e) => setRating(parseFloat(e.target.value))}
                  className="w-full accent-[var(--color-accent)]"
                />
                <div className="flex justify-between text-xs text-[var(--color-text-secondary)] mt-1">
                  <span>0</span>
                  <span>5</span>
                  <span>10</span>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-xs text-[var(--color-text-secondary)] mb-2 text-right">ساعات اللعب</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={hours}
                  onChange={(e) => setHours(parseFloat(e.target.value))}
                  className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[var(--color-accent)]"
                  placeholder="مثال: 25.5"
                />
              </div>

              <div className="mb-4">
                <label className="block text-xs text-[var(--color-text-secondary)] mb-2 text-right">مراجعتك</label>
                <textarea
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  rows={4}
                  className="w-full bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[var(--color-accent)] resize-none"
                  placeholder="اكتب رأيك في اللعبة..."
                />
              </div>

              <button
                onClick={saveEntry}
                disabled={saving}
                className="w-full bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-black font-bold py-2.5 rounded-lg transition-colors disabled:opacity-50"
              >
                {saving ? "جاري الحفظ..." : "حفظ"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

// المكون الرئيسي مع Suspense
export default function GamePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center text-[var(--color-text-secondary)]">
        جاري تحميل الصفحة...
      </div>
    }>
      <GameContent />
    </Suspense>
  );
}