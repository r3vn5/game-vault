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
  { href: "/", label: "Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©", icon: "âŒ‚" },
  { href: "/profile", label: "Ù…ÙƒØªØ¨ØªÙŠ", icon: "â–¤" },
  { href: "/friends", label: "Ø§Ù„Ø£ØµØ¯Ù‚Ø§Ø¡", icon: "â™§" },
  { href: "/following", label: "Ø§Ù„Ù…ØªØ§Ø¨Ø¹Ø©", icon: "â—Ž" },
  { href: "/messages", label: "Ø§Ù„Ø±Ø³Ø§Ø¦Ù„", icon: "âœ‰" },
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
      <div className="cover-overlay"><span>Ø¹Ø±Ø¶ Ø§Ù„ØªÙØ§ØµÙŠÙ„ <span aria-hidden="true">â†—</span></span></div>
      {game.metacritic != null && <span className="cover-score">MC {game.metacritic}</span>}
    </div>
    <div className="pt-3 px-0.5">
      <h3 className="line-clamp-1 text-sm font-bold text-white group-hover:text-[var(--color-accent)] transition-colors">{game.name}</h3>
      <p className="mt-1.5 text-xs text-[var(--color-text-secondary)]">{year ?? "Ù…ÙˆØ¹Ø¯ Ø§Ù„Ø¥ØµØ¯Ø§Ø± ØºÙŠØ± Ù…Ø­Ø¯Ø¯"}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {game.igdbRating != null && <span className="score-chip score-igdb">IGDB {Math.round(game.igdbRating)}</span>}
        {game.rawgRating != null && <span className="score-chip">RAWG {game.rawgRating.toFixed(1)}</span>}{game.metacritic != null && <span className="score-chip score-metacritic">MC {game.metacritic}</span>}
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
        if (!response.ok) throw new Error(data.error || "Ø³Ø¬Ù‘Ù„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ù„Ø¹Ø±Ø¶ Ø§Ù„Ù†Ø´Ø§Ø·.");
        if (active) { setActivities(data.activities || []); setFriendsCount(data.friendsCount || 0); }
      })
      .catch((error) => { if (active) setFeedMessage(error instanceof Error ? error.message : "ØªØ¹Ø°Ø± ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù†Ø´Ø§Ø·."); })
      .finally(() => { if (active) setFeedLoading(false); });
    return () => { active = false; };
  }, []);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) { setMessage("Ø§ÙƒØªØ¨ Ø­Ø±ÙÙŠÙ† Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„ Ù„Ù„Ø¨Ø­Ø«."); return; }
    setLoading(true); setMessage(""); setGames([]); setHasSearched(true);
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ØªØ¹Ø°Ù‘Ø± Ø§Ù„Ø¨Ø­Ø«.");
      setGames(data.games);
      if (!data.games.length) setMessage("Ù…Ø§ Ù„Ù‚ÙŠÙ†Ø§ Ù†ØªØ§Ø¦Ø¬. Ø¬Ø±Ù‘Ø¨ Ø§Ø³Ù… Ù„Ø¹Ø¨Ø© Ù…Ø®ØªÙ„Ù.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ Ø§Ù„Ø¨Ø­Ø«.");
    } finally { setLoading(false); }
  }

  return <div className="site-shell">
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className="desktop-nav" aria-label="Ø§Ù„ØªÙ†Ù‚Ù„ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ">
          {navItems.map((item, index) => <Link key={item.href} href={item.href} className={index === 0 ? "nav-link nav-active" : "nav-link"}>{item.label}</Link>)}
        </nav>
        <div className="header-actions">
          <Link href="/auth" className="sign-in-link">ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„</Link>
          <Link href="/auth" className="create-account">Ø§Ø¨Ø¯Ø£ Ù…Ø¬Ø§Ù†Ø§Ù‹ <span>â†—</span></Link>
        </div>
      </div>
    </header>

    <main className="site-main home-feed-main">
      <section className="home-welcome">
        <div>
          <span className="section-kicker">YOUR GAMING SOCIAL SPACE</span>
          <h1>ÙƒÙ„ Ø­ÙƒØ§ÙŠØ§Øª Ø§Ù„Ù„Ø¹Ø¨ØŒ <span>Ø¨Ù…ÙƒØ§Ù† ÙˆØ§Ø­Ø¯.</span></h1>
          <p>ØªØ§Ø¨Ø¹ Ø¥Ù†Ø¬Ø§Ø²Ø§Øª Ø£ØµØ¯Ù‚Ø§Ø¦ÙƒØŒ Ø§Ù‚Ø±Ø£ Ù…Ø±Ø§Ø¬Ø¹Ø§ØªÙ‡Ù…ØŒ ÙˆØ§ÙƒØªØ´Ù Ù„Ø¹Ø¨ØªÙƒ Ø§Ù„Ù‚Ø§Ø¯Ù…Ø©.</p>
        </div>
        <form onSubmit={search} className="hero-search home-search">
          <span className="search-symbol" aria-hidden="true">âŒ•</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ø§Ø¨Ø­Ø« Ø¹Ù† Ù„Ø¹Ø¨Ø©ØŒ Ø³Ù„Ø³Ù„Ø© Ø£Ùˆ Ù…Ø·ÙˆÙ‘Ø±..." aria-label="Ø§Ø¨Ø­Ø« Ø¹Ù† Ù„Ø¹Ø¨Ø©" />
          <button type="submit" disabled={loading}>{loading ? <span className="loading-dot" /> : "Ø¨Ø­Ø«"} <span aria-hidden="true">â†—</span></button>
        </form>
      </section>

      {hasSearched ? <section className="results-section" aria-live="polite">
        <div className="section-heading">
          <div><span className="section-kicker">GAME DISCOVERY</span><h2>Ù†ØªØ§Ø¦Ø¬ Ø§Ù„Ø¨Ø­Ø« <span>({games.length})</span></h2></div>
          <button className="clear-search" onClick={() => { setHasSearched(false); setGames([]); setMessage(""); setQuery(""); }}>Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„Ù„Ù†Ø´Ø§Ø· Ã—</button>
        </div>
        {loading ? <div className="search-state"><span className="loading-dot" /> Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø¨Ø­Ø« ÙÙŠ Ù…ÙƒØªØ¨Ø© Ø§Ù„Ø£Ù„Ø¹Ø§Ø¨...</div> : message ? <div className="search-state">{message}</div> : <div className="games-grid">{games.map(game => <GameCard key={game.id} game={game} />)}</div>}
      </section> : <div className="feed-layout">
        <section className="activity-column">
          <div className="section-heading feed-heading">
            <div><span className="section-kicker">FRIENDS ACTIVITY</span><h2>Ø¢Ø®Ø± Ø£Ù„Ø¹Ø§Ø¨ Ø®ØªÙ…ÙˆÙ‡Ø§ Ø£ØµØ¯Ù‚Ø§Ø¤Ùƒ</h2></div>
            <span className="feed-count">{friendsCount} Ø£ØµØ¯Ù‚Ø§Ø¡</span>
          </div>
          {feedLoading ? <div className="feed-empty">Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ù†Ø´Ø§Ø· Ø£ØµØ¯Ù‚Ø§Ø¦Ùƒ...</div> :
            feedMessage ? <div className="feed-empty"><p>{feedMessage}</p><Link href="/auth" className="feed-action">ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„</Link></div> :
            activities.length === 0 ? <div className="feed-empty"><span className="empty-icon">âœ¦</span><h3>Ø¨Ø¯Ø§ÙŠØ© Ø­ÙƒØ§ÙŠØ© Ø¬Ø¯ÙŠØ¯Ø©</h3><p>Ù…Ø§ÙƒÙˆ Ù†Ø´Ø§Ø· Ù„Ø­Ø¯ Ø§Ù„Ø¢Ù†. Ø£Ø¶Ù Ø£ØµØ¯Ù‚Ø§Ø¡Ùƒ Ø­ØªÙ‰ ØªØ´ÙˆÙ Ø§Ù„Ø£Ù„Ø¹Ø§Ø¨ Ø§Ù„Ù„ÙŠ Ø®ØªÙ…ÙˆÙ‡Ø§ ÙˆÙ…Ø±Ø§Ø¬Ø¹Ø§ØªÙ‡Ù… Ù‡Ù†Ø§.</p><Link href="/friends" className="feed-action">Ø§Ø¹Ø«Ø± Ø¹Ù„Ù‰ Ø£ØµØ¯Ù‚Ø§Ø¡ <span>â†—</span></Link></div> :
            <div className="activity-list">{activities.map((activity) => (
              <article className="activity-card" key={activity.id}>
                <div className="activity-topline">
                  <Link href={`/users/${activity.user.id}`} className="activity-person">
                    <img src={activity.user.image || "https://api.dicebear.com/7.x/initials/svg?seed=Player"} alt="" />
                    <span><strong>{activity.user.name || "Player"}</strong><small>Ø£Ù†Ù‡Ù‰ Ù„Ø¹Ø¨Ø©</small></span>
                  </Link>
                  <span className="completed-label"><span>âœ“</span> Ù…ÙƒØªÙ…Ù„Ø©</span>
                </div>
                <div className="activity-game">
                  <Link href={`/games/${activity.game.id}`} className="activity-cover">
                    {activity.game.coverUrl ? <img src={activity.game.coverUrl} alt={activity.game.name} loading="lazy" /> : <span>GAME</span>}
                  </Link>
                  <div className="activity-game-info">
                    <Link href={`/games/${activity.game.id}`} className="activity-game-title">{activity.game.name}</Link>
                    <div className="activity-meta">
                      {activity.rating != null && <span className="friend-rating">â˜… {activity.rating.toFixed(1)}<small> / 10</small></span>}
                      {activity.hours != null && <span>{activity.hours} Ø³Ø§Ø¹Ø© Ù„Ø¹Ø¨</span>}
                    </div>
                    {activity.review?.trim() ? <div className="review-content"><span className="review-label">Ù…Ø±Ø§Ø¬Ø¹Ø© {activity.user.name || "Ø§Ù„Ù„Ø§Ø¹Ø¨"}</span><p>{activity.review}</p></div> : <p className="no-review">Ù„Ù… ÙŠÙƒØªØ¨ Ù…Ø±Ø§Ø¬Ø¹Ø© Ù„Ù‡Ø°Ù‡ Ø§Ù„Ù„Ø¹Ø¨Ø©.</p>}
                  </div>
                </div>
              </article>
            ))}</div>}
        </section>
        <aside className="feed-sidebar">
          <section className="sidebar-panel">
            <span className="section-kicker">YOUR SPACE</span>
            <h3>Ø®Ù„Ù‘ Ù…ÙƒØªØ¨ØªÙƒ ØªØ­Ú†ÙŠ Ø¹Ù†Ùƒ.</h3>
            <p>Ø³Ø¬Ù‘Ù„ Ø§Ù„Ø£Ù„Ø¹Ø§Ø¨ Ø§Ù„Ù„ÙŠ Ø®ØªÙ…ØªÙ‡Ø§ØŒ Ù‚ÙŠÙ‘Ù…Ù‡Ø§ØŒ ÙˆØ§ÙƒØªØ¨ Ù…Ø±Ø§Ø¬Ø¹Ø§Øª ØªØ¨Ù‚Ù‰ Ø¨Ù…Ù„ÙÙƒ Ø§Ù„Ø´Ø®ØµÙŠ.</p>
            <Link href="/profile" className="sidebar-link">Ø§ÙØªØ­ Ù…ÙƒØªØ¨ØªÙŠ <span>â†—</span></Link>
          </section>
          <section className="sidebar-panel sidebar-friends">
            <span className="section-kicker">COMMUNITY</span>
            <h3>Ù…Ùˆ ÙˆØ­Ø¯Ùƒ Ø¨Ù‡Ø°Ø§ Ø§Ù„Ø¹Ø§Ù„Ù….</h3>
            <p>Ø£Ø¶Ù Ø£ØµØ¯Ù‚Ø§Ø¡Ùƒ ÙˆØªØ§Ø¨Ø¹ ØªØ¬Ø§Ø±Ø¨Ù‡Ù… Ø£ÙˆÙ„Ø§Ù‹ Ø¨Ø£ÙˆÙ„.</p>
            <Link href="/friends" className="sidebar-link">Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø£ØµØ¯Ù‚Ø§Ø¡ <span>â†—</span></Link>
          </section>
        </aside>
      </div>}
      <footer className="site-footer"><Brand /><p>ØµÙÙ†Ø¹ Ù„Ù„Ø§Ø¹Ø¨ÙŠÙ†ØŒ Ø­ØªÙ‰ ØªØ¨Ù‚Ù‰ ÙƒÙ„ ØªØ¬Ø±Ø¨Ø© Ø¬Ø²Ø¡Ø§Ù‹ Ù…Ù† Ø§Ù„Ø­ÙƒØ§ÙŠØ©.</p><span>GAME VAULT Â© 2026</span></footer>
    </main>
  </div>;
}
