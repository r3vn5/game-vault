"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useLang } from "@/lib/i18n";

export type Game = { id: number; name: string; coverUrl: string | null; metacritic: number | null; genres: string | null };
export type Entry = { id: string; status: string; hours: number | null; rating: number | null; review?: string | null; game: Game };
export type ProfileData = {
  user: { name: string | null; image: string | null; banner: string | null; bio: string | null; favoriteGenre: string | null; library: Entry[]; _count?: { followers: number; following: number } };
  favorites: { game: Game }[];
  lists: { id: string; name: string; items: { game: Game }[] }[];
};

const genresOf = (value: string | null): string[] => { try { return JSON.parse(value || "[]"); } catch { return []; } };
const stars = (rating: number) => { const half = Math.round(rating); return "★".repeat(Math.floor(half / 2)) + (half % 2 ? "½" : ""); };

function Poster({ game, children }: { game: Game; children?: ReactNode }) {
  return (
    <div className="lb-item">
      <Link href={"/games/" + game.id} className="lb-poster" title={game.name}>
        {game.coverUrl ? <img src={game.coverUrl} alt={game.name} loading="lazy" /> : <span>{game.name}</span>}
        <b className="lb-mc">{game.metacritic ?? "—"}</b>
      </Link>
      {children}
    </div>
  );
}

type Props = {
  data: ProfileData;
  actions?: ReactNode;
  owner?: { createList: (name: string) => void; deleteList: (id: string) => void; removeFromList: (listId: string, gameId: number) => void; removeFavorite: (gameId: number) => void };
};

export default function ProfileView({ data, actions, owner }: Props) {
  const { tr } = useLang();
  const [tab, setTab] = useState("profile");
  const [status, setStatus] = useState("all");
  const [name, setName] = useState("");
  const { user, favorites, lists } = data;
  const library = user.library ?? [];
  const reviews = library.filter((e) => e.review);
  const rated = library.filter((e) => e.rating);
  const average = rated.length ? (rated.reduce((s, e) => s + e.rating!, 0) / rated.length).toFixed(1) : "—";
  const histogram = Array.from({ length: 10 }, (_, i) => rated.filter((e) => Math.min(10, Math.max(1, Math.round(e.rating!))) === i + 1).length);
  const genres = new Map<string, number>();
  library.forEach((e) => genresOf(e.game.genres).forEach((g) => genres.set(g, (genres.get(g) ?? 0) + 1)));
  const topGenres = [...genres].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const labels: Record<string, string> = { all: tr("الكل", "All"), playing: tr("ألعبها الآن", "Playing"), completed: tr("أنهيتها", "Completed"), backlog: tr("لاحقاً", "Want to play"), dropped: tr("متروكة", "Dropped") };
  const note = (e: Entry) => <p className="lb-note">{e.rating ? <span className="lb-stars">{stars(e.rating)}</span> : labels[e.status]}</p>;
  const review = (e: Entry) => (
    <article key={e.id} className="lb-review">
      <Poster game={e.game} />
      <div><h3><Link href={"/games/" + e.game.id}>{e.game.name}</Link></h3>{e.rating ? <span className="lb-stars">{stars(e.rating)}</span> : null}<p dir="auto">{e.review}</p></div>
    </article>
  );
  const shown = library.filter((e) => status === "all" || e.status === status);
  const counts = [
    [library.length, tr("ألعاب", "Games")],
    [library.filter((e) => e.status === "completed").length, tr("أنهيتها", "Completed")],
    [Math.round(library.reduce((s, e) => s + (e.hours || 0), 0)), tr("ساعة", "Hours")],
    [lists.length, tr("قوائم", "Lists")],
    ...(user._count ? [[user._count.followers, tr("متابعون", "Followers")], [user._count.following, tr("يتابع", "Following")]] : []),
  ] as [number, string][];

  return (
    <div className="lb">
      {user.banner && <div className="lb-banner"><img src={user.banner} alt="" /></div>}
      <div className="lb-wrap">
        <header className="lb-head">
          <img className="lb-avatar" src={user.image || "https://api.dicebear.com/7.x/initials/svg?seed=" + encodeURIComponent(user.name || "Player")} alt="" />
          <div className="lb-who">
            <h1><bdi>{user.name || "Player"}</bdi></h1>
            {user.bio && <p dir="auto">{user.bio}</p>}
            <div className="lb-actions">{actions}</div>
          </div>
          <dl className="lb-counts">{counts.map(([v, l]) => <div key={l}><dt>{v}</dt><dd>{l}</dd></div>)}</dl>
        </header>

        <nav className="lb-tabs">
          {[["profile", tr("الملف", "Profile")], ["games", tr("الألعاب", "Games")], ["reviews", tr("المراجعات", "Reviews")], ["lists", tr("القوائم", "Lists")]].map(([key, label]) => (
            <button key={key} type="button" className={tab === key ? "on" : ""} onClick={() => setTab(key)}>{label}</button>
          ))}
        </nav>

        {tab === "profile" && (
          <div className="lb-cols">
            <div>
              <h2>{tr("المفضلة", "Favorite games")}</h2>
              <div className="lb-favs">
                {favorites.map(({ game }) => <Poster key={game.id} game={game}>{owner && <button type="button" className="lb-link" onClick={() => owner.removeFavorite(game.id)}>{tr("إزالة", "Remove")}</button>}</Poster>)}
                {Array.from({ length: Math.max(0, 4 - favorites.length) }, (_, i) => <div key={i} className="lb-slot">{owner ? <Link href="/explore">+</Link> : null}</div>)}
              </div>
              <h2>{tr("آخر الإضافات", "Recently added")}</h2>
              {library.length ? <div className="lb-grid">{library.slice(0, 5).map((e) => <Poster key={e.id} game={e.game}>{note(e)}</Poster>)}</div> : <p className="lb-empty">{tr("المكتبة فارغة.", "No games yet.")}</p>}
              {reviews.length > 0 && <><h2>{tr("أحدث المراجعات", "Recent reviews")}</h2>{reviews.slice(0, 3).map(review)}</>}
            </div>
            <aside>
              <h2>{tr("التقييمات", "Ratings")} <small>{average}/10</small></h2>
              <div className="lb-histo" dir="ltr">{histogram.map((n, i) => <i key={i} title={`${i + 1}/10: ${n}`} style={{ height: `${(n / Math.max(1, ...histogram)) * 100}%` }} />)}</div>
              <h2>{tr("أريد ألعبها", "Want to play")}</h2>
              <div className="lb-mini">{library.filter((e) => e.status === "backlog").slice(0, 8).map((e) => <Poster key={e.id} game={e.game} />)}</div>
              {topGenres.length > 0 && <><h2>{tr("أنواعك المفضلة", "Top genres")}</h2>{topGenres.map(([g, n]) => <div key={g} className="lb-genre"><span>{g}</span><b>{n}</b></div>)}</>}
              {user.favoriteGenre && <p className="lb-note">{tr("النوع المفضل", "Favorite genre")}: {user.favoriteGenre}</p>}
            </aside>
          </div>
        )}

        {tab === "games" && (
          <>
            <div className="lb-filters">{Object.entries(labels).map(([key, label]) => <button key={key} type="button" className={status === key ? "on" : ""} onClick={() => setStatus(key)}>{label}</button>)}</div>
            {shown.length ? <div className="lb-grid">{shown.map((e) => <Poster key={e.id} game={e.game}>{note(e)}</Poster>)}</div> : <p className="lb-empty">{tr("لا توجد ألعاب هنا.", "Nothing here.")}</p>}
          </>
        )}

        {tab === "reviews" && (reviews.length ? reviews.map(review) : <p className="lb-empty">{tr("لا توجد مراجعات.", "No reviews yet.")}</p>)}

        {tab === "lists" && (
          <>
            {owner && (
              <form className="lb-form" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { owner.createList(name.trim()); setName(""); } }}>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={tr("اسم قائمة جديدة", "New list name")} />
                <button className="lb-btn">{tr("إنشاء", "Create")}</button>
              </form>
            )}
            {!lists.length && <p className="lb-empty">{tr("لا توجد قوائم.", "No lists yet.")}</p>}
            {lists.map((list) => (
              <section key={list.id}>
                <h2 dir="auto">{list.name} <small>{list.items.length}</small>{owner && <button type="button" className="lb-link" onClick={() => owner.deleteList(list.id)}>{tr("حذف القائمة", "Delete list")}</button>}</h2>
                <div className="lb-grid">{list.items.map(({ game }) => <Poster key={game.id} game={game}>{owner && <button type="button" className="lb-link" onClick={() => owner.removeFromList(list.id, game.id)}>{tr("إزالة", "Remove")}</button>}</Poster>)}</div>
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
