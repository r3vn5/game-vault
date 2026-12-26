"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

type Game = {
  id: number;
  name: string;
  summary: string | null;
  releaseDate: string | null;
  coverUrl: string | null;
  genres: string[];
};

export default function Home() {
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<Game[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) {
      setMessage("اكتب حرفين على الأقل للبحث.");
      return;
    }

    setLoading(true);
    setMessage("");
    setGames([]);
    setHasSearched(true);

    try {
      const response = await fetch(
        `/api/search?q=${encodeURIComponent(query.trim())}`
      );
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || "تعذّر البحث.");
      
      setGames(data.games);
      if (!data.games.length) setMessage("ما لقينا نتائج لهذا البحث.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "حدث خطأ.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex justify-end gap-3 mb-6">
        <Link href="/auth" className="bg-white text-black px-4 py-2 rounded-lg text-sm font-bold">تسجيل الدخول</Link>
        <Link href="/friends" className="bg-[var(--color-bg-secondary)] text-white px-4 py-2 rounded-lg border border-[var(--color-border)] text-sm">الأصدقاء</Link>
        <Link 
          href="/profile" 
          className="flex items-center gap-2 bg-[var(--color-bg-secondary)] hover:bg-[var(--color-border)] text-white px-4 py-2 rounded-lg border border-[var(--color-border)] transition-colors text-sm font-medium"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          حسابي
        </Link>
      </div>

      <div className="text-center mb-12 space-y-4">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight">
          اكتشف ألعابك القادمة
        </h1>
        <p className="text-[var(--color-text-secondary)] text-lg max-w-2xl mx-auto">
          تتبع الألعاب التي أنهيتها، احفظ تلك التي تريد لعبها، وابحث في قاعدة بيانات IGDB الضخمة.
        </p>
      </div>

      <form onSubmit={search} className="flex flex-col sm:flex-row gap-3 max-w-3xl mx-auto mb-12">
        <div className="relative flex-1">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ابحث عن اسم لعبة..."
            className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border)] focus:border-[var(--color-accent)] text-white placeholder-[var(--color-text-secondary)] rounded-xl px-5 py-4 pr-12 outline-none transition-all duration-200 text-right text-lg"
          />
          <svg className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-secondary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <button type="submit" disabled={loading} className="bg-white text-black hover:bg-gray-200 disabled:opacity-50 font-bold px-8 py-4 rounded-xl transition-colors text-lg">
          {loading ? "جاري البحث..." : "بحث"}
        </button>
      </form>

      {message && <p className="text-center text-[var(--color-text-secondary)] mb-8 text-lg">{message}</p>}

      {hasSearched && games.length > 0 && (
        <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
          {games.map((game) => (
            <Link key={game.id} href={`/games/${game.id}`}>
              <article className="group flex flex-col gap-3 bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-xl p-3 hover:border-[var(--color-accent)] transition-all duration-300 cursor-pointer">
                <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-[var(--color-bg-secondary)]">
                  {game.coverUrl ? (
                    <img src={game.coverUrl} alt={game.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--color-text-secondary)] text-xs p-4 text-center">لا يوجد غلاف</div>
                  )}
                </div>
                <div className="flex flex-col px-1">
                  <h3 className="font-bold text-white text-sm leading-tight line-clamp-2 group-hover:text-[var(--color-accent)] transition-colors duration-200">{game.name}</h3>
                  <div className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] mt-2">
                    <span className="bg-[var(--color-bg-secondary)] px-2 py-0.5 rounded text-[10px] font-medium border border-[var(--color-border)]">
                      {game.releaseDate ? new Date(game.releaseDate).getUTCFullYear() : "غير محدد"}
                    </span>
                  </div>
                </div>
              </article>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}