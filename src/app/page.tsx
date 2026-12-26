"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

type Game = {
  id: number; igdbId: number | null; name: string; summary: string | null;
  releaseDate: string | null; coverUrl: string | null; genres: string[];
  igdbRating: number | null; rawgRating: number | null; metacritic: number | null;
};

export default function Home() {
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<Game[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) { setMessage("اكتب حرفين على الأقل للبحث."); return; }
    setLoading(true); setMessage(""); setGames([]); setHasSearched(true);
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذّر البحث.");
      setGames(data.games);
      if (!data.games.length) setMessage("ما لقينا نتائج لهذا البحث.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "حدث خطأ.");
    } finally { setLoading(false); }
  }

  return <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
    <div className="flex justify-end gap-3 mb-8">
      <Link href="/auth" className="bg-white text-black px-4 py-2 rounded-lg text-sm font-bold">تسجيل الدخول / حساب جديد</Link>
      <Link href="/friends" className="bg-[var(--color-bg-secondary)] text-white px-4 py-2 rounded-lg border border-[var(--color-border)] text-sm">الأصدقاء</Link>
      <Link href="/messages" className="bg-[var(--color-bg-secondary)] text-white px-4 py-2 rounded-lg border border-[var(--color-border)] text-sm">الرسائل</Link>
      <Link href="/following" className="bg-[var(--color-bg-secondary)] text-white px-4 py-2 rounded-lg border border-[var(--color-border)] text-sm">المتابَعون</Link>
      <Link href="/profile" className="bg-[var(--color-bg-secondary)] text-white px-4 py-2 rounded-lg border border-[var(--color-border)] text-sm">حسابي</Link>
    </div>

    <div className="text-center mb-12 space-y-4">
      <p className="text-xs tracking-[0.35em] text-[var(--color-accent)] font-bold">YOUR PERSONAL GAME DATABASE</p>
      <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight">كل ألعابك، بمكان واحد.</h1>
      <p className="text-[var(--color-text-secondary)] text-lg max-w-2xl mx-auto">اكتشف الألعاب، قارن تقييمات النقاد واللاعبين، ابنِ مكتبتك، واحتفظ بمراجعاتك الشخصية.</p>
    </div>

    <form onSubmit={search} className="flex flex-col sm:flex-row gap-3 max-w-3xl mx-auto mb-12">
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن لعبة..." className="flex-1 bg-[var(--color-bg-secondary)] border border-[var(--color-border)] focus:border-[var(--color-accent)] text-white placeholder-[var(--color-text-secondary)] rounded-xl px-5 py-4 outline-none text-right text-lg" />
      <button type="submit" disabled={loading} className="bg-white text-black hover:bg-gray-200 disabled:opacity-50 font-bold px-8 py-4 rounded-xl transition-colors text-lg">{loading ? "جاري البحث..." : "بحث"}</button>
    </form>

    {message && <p role="status" className="text-center text-[var(--color-text-secondary)] mb-8 text-sm">{message}</p>}

    {hasSearched && games.length > 0 && <>
      <div className="flex items-center justify-between mb-5"><h2 className="text-xl font-bold text-white">نتائج البحث <span className="text-sm font-normal text-[var(--color-text-secondary)]">({games.length})</span></h2><span className="text-xs text-[var(--color-text-secondary)]">IGDB + RAWG</span></div>
      <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
        {games.map((game) => <Link key={game.id} href={`/games/${game.id}`} className="group">
          <article className="flex h-full flex-col gap-3 bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-xl p-3 hover:border-[var(--color-accent)] transition-all">
            <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-[var(--color-bg-secondary)]">
              {game.coverUrl ? <img src={game.coverUrl} alt={game.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" /> : <div className="w-full h-full flex items-center justify-center text-[var(--color-text-secondary)] text-xs p-4 text-center">لا يوجد غلاف</div>}
            </div>
            <div className="flex flex-col px-1 flex-1">
              <h3 className="font-bold text-white text-sm leading-tight line-clamp-2 group-hover:text-[var(--color-accent)]">{game.name}</h3>
              <p className="text-xs text-[var(--color-text-secondary)] mt-2">{game.releaseDate ? new Date(game.releaseDate).getUTCFullYear() : "موعد الإصدار غير محدد"}</p>
              <div className="mt-auto pt-3 flex flex-wrap gap-1.5 text-[10px]">
                {game.metacritic != null && <span className="rounded bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-2 py-1 text-white">MC {game.metacritic}</span>}
                {game.igdbRating != null && <span className="rounded bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-2 py-1 text-[var(--color-accent)]">IGDB {Math.round(game.igdbRating)}</span>}
                {game.rawgRating != null && <span className="rounded bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-2 py-1 text-white">RAWG {game.rawgRating.toFixed(1)}/5</span>}
              </div>
            </div>
          </article>
        </Link>)}
      </section>
      <p className="text-xs text-[var(--color-text-secondary)] mt-6">بيانات وتقييمات RAWG مستخدمة بإذن API — <a href="https://rawg.io" target="_blank" rel="noreferrer" className="underline">RAWG</a>. معلومات الألعاب من <a href="https://www.igdb.com" target="_blank" rel="noreferrer" className="underline">IGDB</a>.</p>
    </>}
  </main>;
}
