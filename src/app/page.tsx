"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

type Game = {
  id: number; igdbId: number | null; name: string; summary: string | null;
  releaseDate: string | null; coverUrl: string | null; genres: string[];
  igdbRating: number | null; rawgRating: number | null; metacritic: number | null;
};

const nav = [
  { href: "/", label: "الرئيسية" },
  { href: "/profile", label: "مكتبتي" },
  { href: "/friends", label: "الأصدقاء" },
  { href: "/following", label: "المتابعة" },
  { href: "/messages", label: "الرسائل" },
];
const featured = [
  { name: "Elden Ring", image: "https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/library_hero.jpg", label: "رحلة لا تُنسى" },
  { name: "Control", image: "https://cdn.cloudflare.steamstatic.com/steam/apps/870780/library_hero.jpg", label: "عالم غامض" },
  { name: "Hollow Knight", image: "https://cdn.cloudflare.steamstatic.com/steam/apps/367520/library_hero.jpg", label: "استكشف المجهول" },
];

function Brand() {
  return <Link href="/" className="gv-brand" aria-label="Game Vault"><span className="gv-brand-icon">G</span><span>GAME<span>VAULT</span></span></Link>;
}
function GameCard({ game }: { game: Game }) {
  const year = game.releaseDate ? new Date(game.releaseDate).getUTCFullYear() : null;
  return <Link href={"/games/" + game.id} className="gv-game-card">
    <div className="gv-game-cover">{game.coverUrl ? <img src={game.coverUrl} alt={game.name} loading="lazy" /> : <div className="gv-cover-empty">NO COVER</div>}
      {game.metacritic != null && <span className="gv-metacritic">{game.metacritic}</span>}</div>
    <div className="gv-game-meta"><strong>{game.name}</strong><span>{year ?? "تاريخ الإصدار غير معروف"}</span>
      <div>{game.igdbRating != null && <small>IGDB {Math.round(game.igdbRating)}</small>}{game.rawgRating != null && <small>RAWG {game.rawgRating.toFixed(1)}</small>}</div>
    </div>
  </Link>;
}
export default function Home() {
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<Game[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) { setMessage("اكتب حرفين على الأقل للبحث."); setSearched(true); return; }
    setLoading(true); setMessage(""); setGames([]); setSearched(true);
    try {
      const response = await fetch("/api/search?q=" + encodeURIComponent(query.trim()));
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذّر البحث.");
      setGames(data.games ?? []);
      if (!data.games?.length) setMessage("ما لقينا نتائج. جرّب اسم لعبة مختلف.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "حدث خطأ أثناء البحث."); }
    finally { setLoading(false); }
  }
  return <div className="gv-shell">
    <header className="gv-header"><div className="gv-header-inner">
      <Brand />
      <nav className="gv-nav" aria-label="التنقل الرئيسي">{nav.map(item => <Link key={item.href} href={item.href} className={item.href === "/" ? "active" : ""}>{item.label}</Link>)}</nav>
      <div className="gv-header-actions"><Link href="/updates" className="gv-updates-link">التحديثات <i>↗</i></Link><Link href="/auth" className="gv-login">دخول الحساب</Link></div>
    </div></header>
    <main className="gv-main">
      <section className="gv-hero">
        <div className="gv-hero-copy">
          <div className="gv-kicker"><span /> مساحة اللاعب، بطريقتك</div>
          <h1>مو بس تلعبها.<br /><em>خلّها تنحفظ.</em></h1>
          <p>كل ألعابك بمكان واحد. اكتشف تجارب جديدة، ابنِ مكتبتك، قيّم ألعابك وتابع رحلات أصدقائك.</p>
          <form className="gv-search" onSubmit={search}><span aria-hidden="true">⌕</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="ابحث عن لعبة..." aria-label="ابحث عن لعبة" /><button disabled={loading}>{loading ? "..." : "ابحث"} <b>↗</b></button></form>
          <div className="gv-data-note">GAME DATABASE <span>IGDB</span><span>RAWG</span><span>METACRITIC</span></div>
        </div>
        <div className="gv-feature-art"><div className="gv-feature-backdrop" />
          {featured.map((game, index) => <div key={game.name} className={"gv-feature-card gv-feature-" + (index + 1)} style={{ backgroundImage: 'linear-gradient(0deg,rgba(5,8,7,.88),transparent 70%),url("' + game.image + '")' }}><span>{game.label}</span><strong>{game.name}</strong></div>)}
          <div className="gv-feature-stamp"><b>YOUR</b><b>GAME</b><b>STORY.</b></div>
        </div>
      </section>
      {searched ? <section className="gv-section gv-results" aria-live="polite">
        <div className="gv-section-heading"><div><span className="gv-overline">DISCOVERY / SEARCH</span><h2>نتائج البحث <small>{games.length}</small></h2></div><button onClick={() => { setSearched(false); setGames([]); setMessage(""); setQuery(""); }}>مسح البحث ×</button></div>
        {loading ? <div className="gv-empty">جاري البحث في مكتبة الألعاب...</div> : message ? <div className="gv-empty">{message}</div> : <div className="gv-games-grid">{games.map(game => <GameCard key={game.id} game={game} />)}</div>}
      </section> : <>
        <section className="gv-shortcuts" aria-label="اختصارات">
          <Link href="/profile"><span>01</span><div><b>مكتبتك</b><small>نظّم ألعابك وتابع تقدمك</small></div><i>↗</i></Link>
          <Link href="/friends"><span>02</span><div><b>المجتمع</b><small>اكتشف اللاعبين وأصدقاءك</small></div><i>↗</i></Link>
          <Link href="/updates"><span>03</span><div><b>آخر التحديثات</b><small>تابع تطور Game Vault</small></div><i>↗</i></Link>
        </section>
        <section className="gv-section"><div className="gv-section-heading"><div><span className="gv-overline">MAKE IT YOURS</span><h2>مكتبتك. قصتك.</h2></div><p>مو مجرد قائمة ألعاب — سجلّ رحلتك كلاعب.</p></div>
          <div className="gv-feature-links">
            <Link href="/profile" className="gv-feature-link gv-library-link"><span>YOUR COLLECTION / 01</span><div><b>كل ألعابك،<br />مرتّبة بمكان واحد.</b><small>افتح مكتبتك الشخصية ↗</small></div></Link>
            <Link href="/friends" className="gv-feature-link gv-community-link"><span>YOUR PEOPLE / 02</span><div><b>ذوقك مو<br />لازم يبقى وحدك.</b><small>اكتشف مجتمع اللاعبين ↗</small></div></Link>
            <Link href="/profile" className="gv-feature-link gv-journal-link"><span>YOUR JOURNAL / 03</span><div><b>قيّمها، اكتب عنها،<br />وتذكّرها.</b><small>وثّق تجربتك ↗</small></div></Link>
          </div>
        </section>
      </>}
      <footer className="gv-footer"><Brand /><span>مساحة تحفظ كل تجربة لعب.</span><small>GAME VAULT © 2026</small></footer>
    </main>
  </div>;
}
