"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

type Game = {
  id: number; igdbId: number | null; name: string; summary: string | null;
  releaseDate: string | null; coverUrl: string | null; genres: string[];
  igdbRating: number | null; rawgRating: number | null; metacritic: number | null;
};

const navItems = [
  { href: "/", label: "الرئيسية", icon: "⌂" },
  { href: "/profile", label: "مكتبتي", icon: "▤" },
  { href: "/friends", label: "الأصدقاء", icon: "♧" },
  { href: "/following", label: "المتابعة", icon: "◎" },
  { href: "/messages", label: "الرسائل", icon: "✉" },
];

const showcase = [
  { name: "ELDEN RING", image: "https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/library_hero.jpg", tone: "from-amber-950/80" },
  { name: "HOLLOW KNIGHT", image: "https://cdn.cloudflare.steamstatic.com/steam/apps/367520/library_hero.jpg", tone: "from-indigo-950/80" },
  { name: "CONTROL", image: "https://cdn.cloudflare.steamstatic.com/steam/apps/870780/library_hero.jpg", tone: "from-red-950/80" },
  { name: "HADES", image: "https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/library_hero.jpg", tone: "from-orange-950/80" },
];

function Brand() {
  return <Link href="/" className="flex items-center gap-3 group" aria-label="Game Vault home">
    <span className="brand-mark"><span>G</span></span>
    <span className="text-lg font-black tracking-tight text-white">GAME<span className="text-[var(--color-accent)]">VAULT</span></span>
  </Link>;
}

function GameCard({ game }: { game: Game }) {
  const year = game.releaseDate ? new Date(game.releaseDate).getUTCFullYear() : null;
  return <Link href={`/games/${game.id}`} className="game-card group">
    <div className="game-cover">
      {game.coverUrl ? <img src={game.coverUrl} alt={game.name} loading="lazy" /> : <div className="cover-empty">NO COVER</div>}
      <div className="cover-overlay"><span>عرض التفاصيل <span aria-hidden="true">↗</span></span></div>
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

    <main className="site-main">
      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> مساحة اللاعب الشخصية</div>
          <h1>كل لعبة لها<br /><span>حكاية.</span> احتفظ بها.</h1>
          <p className="hero-description">اكتشف ألعابك القادمة، رتّب مكتبتك، قيّم تجاربك وشارك ذوقك مع أصدقائك. كل عالمك gaming بمكان واحد.</p>
          <form onSubmit={search} className="hero-search">
            <span className="search-symbol" aria-hidden="true">⌕</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن لعبة، سلسلة أو مطوّر..." aria-label="ابحث عن لعبة" />
            <button type="submit" disabled={loading}>{loading ? <span className="loading-dot" /> : "بحث"} <span aria-hidden="true">↗</span></button>
          </form>
          <div className="hero-footnote"><span>✦</span> مدعوم ببيانات IGDB و RAWG وتقييمات Metacritic</div>
        </div>
        <div className="hero-art" aria-label="مجموعة من أغلفة الألعاب">
          <div className="art-glow" />
          <div className="art-grid">
            {showcase.map((game, i) => <div key={game.name} className={`art-tile art-tile-${i + 1}`}>
              <img src={game.image} alt={game.name} />
              <div className="art-shade" />
              <span>{game.name}</span>
            </div>)}
          </div>
          <div className="floating-note"><span className="note-star">✦</span><div><strong>YOUR GAME JOURNAL</strong><small>Track every adventure.</small></div></div>
        </div>
      </section>

      <section className="value-strip" aria-label="مميزات Game Vault">
        <div><span className="value-icon">▤</span><p><strong>مكتبتك</strong><small>كل ألعابك منظمة</small></p></div>
        <div><span className="value-icon">✳</span><p><strong>تقييمات متعددة</strong><small>قارن آراء اللاعبين والنقاد</small></p></div>
        <div><span className="value-icon">♧</span><p><strong>مجتمعك</strong><small>تابع أصدقاءك واكتشف ذوقهم</small></p></div>
        <div><span className="value-icon">✎</span><p><strong>مراجعاتك</strong><small>وثّق كل تجربة بطريقتك</small></p></div>
      </section>

      {hasSearched ? <section className="results-section" aria-live="polite">
        <div className="section-heading">
          <div><span className="section-kicker">GAME DISCOVERY</span><h2>نتائج البحث <span>({games.length})</span></h2></div>
          <button className="clear-search" onClick={() => { setHasSearched(false); setGames([]); setMessage(""); setQuery(""); }}>العودة للرئيسية ×</button>
        </div>
        {loading ? <div className="search-state"><span className="loading-dot" /> جاري البحث في مكتبة الألعاب...</div> : message ? <div className="search-state">{message}</div> : <div className="games-grid">{games.map(game => <GameCard key={game.id} game={game} />)}</div>}
        {games.length > 0 && <p className="source-note">مصادر البيانات: IGDB · RAWG · <a href="https://www.metacritic.com/" target="_blank" rel="noreferrer">Metacritic</a></p>}
      </section> : <section className="discover-section">
        <div className="section-heading">
          <div><span className="section-kicker">BUILT FOR YOUR BACKLOG</span><h2>ابدأ مجموعتك.</h2></div>
          <p className="section-aside">مو مجرد قائمة ألعاب.<br />هذا سجلّ رحلتك كلاعب.</p>
        </div>
        <div className="discover-grid">
          <Link href="/profile" className="discover-card discover-library">
            <span className="discover-number">01 / LIBRARY</span><div className="discover-content"><span className="discover-icon">▤</span><h3>ابنِ مكتبتك</h3><p>ألعاب تنتظرها، ألعاب تعيشها، وتجارب خلصتها وتريد تتذكرها.</p><span className="discover-cta">افتح مكتبتك <b>↗</b></span></div>
            <div className="library-decoration"><i /><i /><i /><i /></div>
          </Link>
          <Link href="/friends" className="discover-card discover-social">
            <span className="discover-number">02 / COMMUNITY</span><div className="discover-content"><span className="discover-icon">♧</span><h3>اكتشف مجتمعك</h3><p>تابع اللاعبين، شوف شنو يلعبون، وتبادل التوصيات والآراء.</p><span className="discover-cta">اكتشف الأصدقاء <b>↗</b></span></div>
            <div className="social-decoration"><span>G</span><span>V</span><span>✦</span></div>
          </Link>
          <Link href="/profile" className="discover-card discover-journal">
            <span className="discover-number">03 / YOUR JOURNAL</span><div className="discover-content"><span className="discover-icon">✎</span><h3>خلّي رأيك يبقى</h3><p>قيّم ألعابك، اكتب مراجعاتك وسجّل ساعات اللعب وكل التفاصيل.</p><span className="discover-cta">اكتب أول مراجعة <b>↗</b></span></div>
            <div className="journal-decoration">10<span>/</span>10</div>
          </Link>
        </div>
      </section>}
      <footer className="site-footer"><Brand /><p>صُنع للاعبين، حتى تبقى كل تجربة جزء من الحكاية.</p><span>GAME VAULT © 2026</span></footer>
    </main>

    <nav className="mobile-nav" aria-label="التنقل">
      {navItems.filter((item) => item.href !== "/following").map((item, index) => <Link key={item.href} href={item.href} className={index === 0 ? "mobile-nav-item mobile-nav-active" : "mobile-nav-item"}><span>{item.icon}</span><small>{item.label}</small></Link>)}
    </nav>
  </div>;
}
