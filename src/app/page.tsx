"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Game = {
  id: number; name: string; summary: string | null; releaseDate: string | null;
  coverUrl: string | null; igdbRating: number | null; rawgRating: number | null; metacritic: number | null;
};
type Activity = {
  id: string; rating: number | null; hours: number | null; review: string | null;
  user: { id: string; name: string | null; image: string | null };
  game: { id: number; name: string; coverUrl: string | null; releaseDate: string | null };
};

const navItems = [
  { href: "/", label: "الرئيسية", icon: "⌂" },
  { href: "/profile", label: "مكتبتي", icon: "▤" },
  { href: "/friends", label: "الأصدقاء", icon: "♧" },
  { href: "/following", label: "المتابعة", icon: "◎" },
  { href: "/messages", label: "الرسائل", icon: "✉" },
];

function Brand() {
  return <Link href="/" className="flex items-center gap-3" aria-label="Game Vault home">
    <span className="brand-mark"><span>G</span></span>
    <span className="text-lg font-black tracking-tight text-white">GAME<span className="text-[var(--color-accent)]">VAULT</span></span>
  </Link>;
}

function GameCard({ game }: { game: Game }) {
  const year = game.releaseDate ? new Date(game.releaseDate).getUTCFullYear() : null;
  return <Link href={`/games/${game.id}`} className="game-card group">
    <div className="game-cover">
      {game.coverUrl ? <img src={game.coverUrl} alt={game.name} loading="lazy" /> : <div className="cover-empty">NO COVER</div>}
      <div className="cover-overlay"><span>عرض التفاصيل ↗</span></div>
      {game.metacritic != null && <span className="cover-score">{game.metacritic}</span>}
    </div>
    <div className="pt-3 px-0.5">
      <h3 className="line-clamp-1 text-sm font-bold text-white group-hover:text-[var(--color-accent)] transition-colors">{game.name}</h3>
      <p className="mt-1.5 text-xs text-[var(--color-text-secondary)]">{year ?? "موعد الإصدار غير محدد"}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {game.igdbRating != null && <span className="score-chip score-igdb">IGDB {Math.round(game.igdbRating)}</span>}
        {game.rawgRating != null && <span className="score-chip">RAWG {game.rawgRating.toFixed(1)}</span>}
      </div>
    </div>
  </Link>;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<Game[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [friendsCount, setFriendsCount] = useState(0);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedMessage, setFeedMessage] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/feed")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "سجّل الدخول لعرض النشاط.");
        if (active) { setActivities(data.activities || []); setFriendsCount(data.friendsCount || 0); }
      })
      .catch((error) => { if (active) setFeedMessage(error instanceof Error ? error.message : "تعذر تحميل النشاط."); })
      .finally(() => { if (active) setFeedLoading(false); });
    return () => { active = false; };
  }, []);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) { setMessage("اكتب حرفين على الأقل للبحث."); return; }
    setLoading(true); setMessage(""); setGames([]); setHasSearched(true);
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذّر البحث.");
      setGames(data.games);
      if (!data.games.length) setMessage("ما لقينا نتائج. جرّب اسم لعبة مختلف.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "حدث خطأ أثناء البحث.");
    } finally { setLoading(false); }
  }

  return <div className="site-shell">
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className="desktop-nav" aria-label="التنقل الرئيسي">
          {navItems.map((item, index) => <Link key={item.href} href={item.href} className={index === 0 ? "nav-link nav-active" : "nav-link"}>{item.label}</Link>)}
        </nav>
        <div className="header-actions">
          <Link href="/auth" className="sign-in-link">تسجيل الدخول</Link>
          <Link href="/auth" className="create-account">ابدأ مجاناً <span>↗</span></Link>
        </div>
      </div>
    </header>

    <main className="site-main home-feed-main">
      <section className="home-welcome">
        <div>
          <span className="section-kicker">YOUR GAMING SOCIAL SPACE</span>
          <h1>كل حكايات اللعب، <span>بمكان واحد.</span></h1>
          <p>تابع إنجازات أصدقائك، اقرأ مراجعاتهم، واكتشف لعبتك القادمة.</p>
        </div>
        <form onSubmit={search} className="hero-search home-search">
          <span className="search-symbol" aria-hidden="true">⌕</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن لعبة، سلسلة أو مطوّر..." aria-label="ابحث عن لعبة" />
          <button type="submit" disabled={loading}>{loading ? <span className="loading-dot" /> : "بحث"} <span aria-hidden="true">↗</span></button>
        </form>
      </section>

      {hasSearched ? <section className="results-section" aria-live="polite">
        <div className="section-heading">
          <div><span className="section-kicker">GAME DISCOVERY</span><h2>نتائج البحث <span>({games.length})</span></h2></div>
          <button className="clear-search" onClick={() => { setHasSearched(false); setGames([]); setMessage(""); setQuery(""); }}>العودة للنشاط ×</button>
        </div>
        {loading ? <div className="search-state"><span className="loading-dot" /> جاري البحث في مكتبة الألعاب...</div> : message ? <div className="search-state">{message}</div> : <div className="games-grid">{games.map(game => <GameCard key={game.id} game={game} />)}</div>}
      </section> : <div className="feed-layout">
        <section className="activity-column">
          <div className="section-heading feed-heading">
            <div><span className="section-kicker">FRIENDS ACTIVITY</span><h2>آخر ألعاب ختموها أصدقاؤك</h2></div>
            <span className="feed-count">{friendsCount} أصدقاء</span>
          </div>
          {feedLoading ? <div className="feed-empty">جاري تحميل نشاط أصدقائك...</div> :
            feedMessage ? <div className="feed-empty"><p>{feedMessage}</p><Link href="/auth" className="feed-action">تسجيل الدخول</Link></div> :
            activities.length === 0 ? <div className="feed-empty"><span className="empty-icon">✦</span><h3>بداية حكاية جديدة</h3><p>ماكو نشاط لحد الآن. أضف أصدقاءك حتى تشوف الألعاب اللي ختموها ومراجعاتهم هنا.</p><Link href="/friends" className="feed-action">اعثر على أصدقاء <span>↗</span></Link></div> :
            <div className="activity-list">{activities.map((activity) => (
              <article className="activity-card" key={activity.id}>
                <div className="activity-topline">
                  <Link href={`/users/${activity.user.id}`} className="activity-person">
                    <img src={activity.user.image || "https://api.dicebear.com/7.x/initials/svg?seed=Player"} alt="" />
                    <span><strong>{activity.user.name || "Player"}</strong><small>أنهى لعبة</small></span>
                  </Link>
                  <span className="completed-label"><span>✓</span> مكتملة</span>
                </div>
                <div className="activity-game">
                  <Link href={`/games/${activity.game.id}`} className="activity-cover">
                    {activity.game.coverUrl ? <img src={activity.game.coverUrl} alt={activity.game.name} loading="lazy" /> : <span>GAME</span>}
                  </Link>
                  <div className="activity-game-info">
                    <Link href={`/games/${activity.game.id}`} className="activity-game-title">{activity.game.name}</Link>
                    <div className="activity-meta">
                      {activity.rating != null && <span className="friend-rating">★ {activity.rating.toFixed(1)}<small> / 10</small></span>}
                      {activity.hours != null && <span>{activity.hours} ساعة لعب</span>}
                    </div>
                    {activity.review?.trim() ? <div className="review-content"><span className="review-label">مراجعة {activity.user.name || "اللاعب"}</span><p>{activity.review}</p></div> : <p className="no-review">لم يكتب مراجعة لهذه اللعبة.</p>}
                  </div>
                </div>
              </article>
            ))}</div>}
        </section>
        <aside className="feed-sidebar">
          <section className="sidebar-panel">
            <span className="section-kicker">YOUR SPACE</span>
            <h3>خلّ مكتبتك تحچي عنك.</h3>
            <p>سجّل الألعاب اللي ختمتها، قيّمها، واكتب مراجعات تبقى بملفك الشخصي.</p>
            <Link href="/profile" className="sidebar-link">افتح مكتبتي <span>↗</span></Link>
          </section>
          <section className="sidebar-panel sidebar-friends">
            <span className="section-kicker">COMMUNITY</span>
            <h3>مو وحدك بهذا العالم.</h3>
            <p>أضف أصدقاءك وتابع تجاربهم أولاً بأول.</p>
            <Link href="/friends" className="sidebar-link">إدارة الأصدقاء <span>↗</span></Link>
          </section>
        </aside>
      </div>}
      <footer className="site-footer"><Brand /><p>صُنع للاعبين، حتى تبقى كل تجربة جزءاً من الحكاية.</p><span>GAME VAULT © 2026</span></footer>
    </main>
  </div>;
}
