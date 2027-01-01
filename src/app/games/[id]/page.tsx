"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import GameCollections from "@/components/game-collections";

type GameDetails = {
  id: number; igdbId: number | null; rawgId: number | null; slug: string | null;
  name: string; summary: string | null; description: string | null;
  releaseDate: string | null; coverUrl: string | null; backgroundImage: string | null;
  rating: number | null; metacritic: number | null; metacriticUrl: string | null;
  igdbRating: number | null; igdbRatingCount: number | null;
  igdbAggregatedRating: number | null; igdbAggregatedRatingCount: number | null;
  rawgRating: number | null; rawgRatingCount: number | null;
  genres: string[]; platforms: string[]; developers: string[]; publishers: string[];
  screenshots: string[]; artworks: string[]; videos: { video_id: string; name?: string }[];
  themes: string[]; gameModes: string[]; playerPerspectives: string[]; gameEngines: string[];
  ageRating: unknown[]; franchises: string[]; collections: string[];
  websites: { url: string; category?: number }[]; playtime: number | null; esrbRating: string | null;
  sources: { igdb: string | null; rawg: string | null; metacritic: string | null };
};
type UserGameEntry = { id: string; status: string; hours: number | null; rating: number | null; review: string | null };

function Score({ label, value, count, suffix = "/100", href }: { label: string; value: number | null; count?: number | null; suffix?: string; href?: string | null }) {
  const body = <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-4">
    <p className="text-xs text-[var(--color-text-secondary)] mb-2">{label}</p>
    <p className="text-3xl font-extrabold text-white">{value == null ? "—" : `${value.toFixed(1)}`}<span className="text-xs font-normal text-[var(--color-text-secondary)] ml-1">{suffix}</span></p>
    {count != null && <p className="text-xs text-[var(--color-text-secondary)] mt-1">{count.toLocaleString()} تقييم</p>}
  </div>;
  return href ? <a href={href} target="_blank" rel="noreferrer" className="block hover:border-[var(--color-accent)]">{body}</a> : body;
}

function Tags({ title, values }: { title: string; values: string[] }) {
  if (!values?.length) return null;
  return <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-5">
    <h2 className="font-bold text-white mb-3">{title}</h2>
    <div className="flex flex-wrap gap-2">{values.map((value) => <span key={value} className="rounded-full border border-[var(--color-border)] bg-[var(--color-bg-primary)] px-3 py-1.5 text-sm text-[var(--color-text-secondary)]">{value}</span>)}</div>
  </section>;
}

function GameContent() {
  const params = useParams();
  const router = useRouter();
  const gameId = String(params.id);
  const [game, setGame] = useState<GameDetails | null>(null);
  const [entry, setEntry] = useState<UserGameEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(0);
  const [hours, setHours] = useState(0);
  const [review, setReview] = useState("");
  const [status, setStatus] = useState("backlog");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch(`/api/games/${gameId}`);
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "تعذر تحميل اللعبة");
        if (!active) return;
        setGame(payload.game);
        const userResponse = await fetch(`/api/games/${gameId}/user`);
        if (userResponse.ok) {
          const userPayload = await userResponse.json();
          if (userPayload.entry && active) {
            setEntry(userPayload.entry);
            setRating(userPayload.entry.rating ?? 0);
            setHours(userPayload.entry.hours ?? 0);
            setReview(userPayload.entry.review ?? "");
            setStatus(userPayload.entry.status ?? "backlog");
          }
        }
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : "حدث خطأ");
      } finally { if (active) setLoading(false); }
    }
    load();
    return () => { active = false; };
  }, [gameId]);

  async function removeEntry() {
    if (!entry || removing) return;
    setRemoving(true); setMessage("");
    try {
      const response = await fetch(`/api/games/${gameId}/user`, { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 401) router.push("/auth");
        throw new Error(payload.error || "تعذر إزالة اللعبة");
      }
      setEntry(null); setRating(0); setHours(0); setReview(""); setStatus("backlog");
      setMessage("تمت إزالة اللعبة من مكتبتك.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "فشلت الإزالة"); }
    finally { setRemoving(false); }
  }

  async function saveEntry() {
    setSaving(true); setMessage("");
    try {
      const response = await fetch(`/api/games/${gameId}/user`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, hours, review, status }),
      });
      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 401) router.push("/auth");
        throw new Error(payload.error || "تعذر حفظ المكتبة");
      }
      setEntry(payload.entry); setMessage("تم حفظ اللعبة في مكتبتك.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "فشل الحفظ"); }
    finally { setSaving(false); }
  }

  if (loading) return <main className="gv-page min-h-screen grid place-items-center text-white">جاري تحميل تفاصيل اللعبة...</main>;
  if (!game) return <main className="gv-page min-h-screen grid place-items-center text-white"><div>{message || "اللعبة غير موجودة"} <Link href="/" className="underline">الرئيسية</Link></div></main>;

  const screenshots = [...game.screenshots, ...game.artworks].filter((url, index, all) => url && all.indexOf(url) === index).slice(0, 12);
  const officialSites = game.websites.filter((site) => site.url?.startsWith("https://") || site.url?.startsWith("http://"));
  const year = game.releaseDate ? new Date(game.releaseDate).getUTCFullYear() : null;

  return <main className="gv-page min-h-screen bg-[var(--color-bg-primary)] pb-20">
    <div className="relative min-h-[420px] overflow-hidden bg-[var(--color-bg-secondary)]">
      {game.backgroundImage && <img src={game.backgroundImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30 blur-[1px]" />}
      <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-bg-primary)] via-[var(--color-bg-primary)]/70 to-black/20" />
      <div className="relative max-w-6xl mx-auto px-4 pt-6">
        <Link href="/" className="text-sm text-white/80 hover:text-white">← العودة إلى البحث</Link>
        <div className="flex flex-col sm:flex-row items-end gap-6 pt-24 pb-8">
          {game.coverUrl && <img src={game.coverUrl} alt={game.name} className="w-40 sm:w-52 rounded-xl shadow-2xl border border-white/10" />}
          <div className="flex-1 text-right">
            <div className="flex flex-wrap gap-2 mb-3">{game.genres.slice(0, 5).map((genre) => <span key={genre} className="rounded-full bg-white/10 px-3 py-1 text-xs text-white">{genre}</span>)}</div>
            <h1 className="text-4xl sm:text-6xl font-black text-white mb-3">{game.name}</h1>
            <p className="text-sm text-white/70">{[year, game.developers.slice(0, 2).join("، ")].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
      </div>
    </div>

    <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-7">
      <div className="space-y-7">
        <section>
          <h2 className="text-xl font-bold text-white mb-3">التقييمات</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Score label="Metacritic · تقييم النقاد" value={game.metacritic} count={null} href={game.metacriticUrl} />
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-4"><p className="text-xs text-[var(--color-text-secondary)] mb-2">تقييمك الشخصي</p><p className="text-3xl font-extrabold text-white">{entry?.rating == null ? "—" : entry.rating.toFixed(1)}<span className="text-xs font-normal text-[var(--color-text-secondary)] mr-1">/10</span></p><p className="text-xs text-[var(--color-text-secondary)] mt-1">رأيك أنت، مو تقييم عام.</p></div>
          </div>
          <p className="text-xs text-[var(--color-text-secondary)] mt-2">نعرض Metacritic كمقياس نقدي خارجي، ونفصل عنه تقييمك الشخصي.</p>
        </section>

        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-5">
          <h2 className="text-xl font-bold text-white mb-3">نبذة عن اللعبة</h2>
          <p className="text-[var(--color-text-secondary)] leading-8 whitespace-pre-line">{game.summary || game.description || "لا تتوفر نبذة لهذه اللعبة حالياً."}</p>
          {game.description && game.summary && game.description !== game.summary && <details className="mt-4"><summary className="cursor-pointer text-sm text-[var(--color-accent)]">قراءة وصف إضافي</summary><p className="mt-3 text-[var(--color-text-secondary)] leading-8 whitespace-pre-line">{game.description}</p></details>}
        </section>

        {screenshots.length > 0 && <section>
          <h2 className="text-xl font-bold text-white mb-3">صور من اللعبة</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{screenshots.map((url) => <a key={url} href={url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-[var(--color-border)]"><img src={url} alt={`لقطة من ${game.name}`} loading="lazy" className="w-full aspect-video object-cover hover:scale-[1.02] transition-transform" /></a>)}</div>
        </section>}

        {game.videos.length > 0 && <section>
          <h2 className="text-xl font-bold text-white mb-3">فيديوهات وتريلرات</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{game.videos.slice(0, 4).map((video) => <div key={video.video_id} className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)]"><iframe className="w-full aspect-video" src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.video_id)}`} title={video.name || `فيديو ${game.name}`} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /><p className="p-3 text-sm text-white">{video.name || "فيديو اللعبة"}</p></div>)}</div>
        </section>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Tags title="المنصات" values={game.platforms} />
          <Tags title="الأنواع والمواضيع" values={[...game.genres, ...game.themes]} />
          <Tags title="أنماط اللعب" values={game.gameModes} />
          <Tags title="منظور اللعب" values={game.playerPerspectives} />
          <Tags title="المطورون" values={game.developers} />
          <Tags title="الناشرون" values={game.publishers} />
          <Tags title="محركات الألعاب" values={game.gameEngines} />
          <Tags title="السلاسل والمجموعات" values={[...game.franchises, ...game.collections]} />
        </div>

        {officialSites.length > 0 && <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-5">
          <h2 className="font-bold text-white mb-3">روابط ومصادر</h2>
          <div className="flex flex-wrap gap-3">{officialSites.map((site) => <a key={site.url} href={site.url} target="_blank" rel="noreferrer" className="text-sm text-[var(--color-accent)] underline break-all">{new URL(site.url).hostname}</a>)}</div>
        </section>}
        <div className="text-xs text-[var(--color-text-secondary)] flex flex-wrap gap-3">
          {game.sources.igdb && <a href={game.sources.igdb} target="_blank" rel="noreferrer" className="underline">بيانات IGDB</a>}
          {game.sources.rawg && <a href="https://rawg.io" target="_blank" rel="noreferrer" className="underline">بيانات وصور RAWG</a>}
          {game.sources.metacritic && <a href={game.sources.metacritic} target="_blank" rel="noreferrer" className="underline">Metacritic</a>}
          <span>Game data powered by IGDB and RAWG.</span>
        </div>
      </div>

      <aside>
        <GameCollections gameId={game.id} />
        <div className="sticky top-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-5 space-y-4">
          <h2 className="font-bold text-white text-lg">مكتبتي</h2>
          {entry && <p className="text-xs text-[var(--color-accent)]">اللعبة محفوظة في مكتبتك</p>}
          <label className="block text-sm text-[var(--color-text-secondary)]">الحالة
            <select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-primary)] p-3 text-white">
              <option value="backlog">قائمة الانتظار</option><option value="playing">ألعبها الآن</option><option value="completed">مكتملة</option><option value="dropped">متروكة</option>
            </select>
          </label>
          <label className="block text-sm text-[var(--color-text-secondary)]">تقييمك: {rating ? rating.toFixed(1) : "—"} / 10
            <input type="range" min="0" max="10" step="0.5" value={rating} onChange={(event) => setRating(Number(event.target.value))} className="mt-3 w-full accent-[var(--color-accent)]" />
          </label>
          <label className="block text-sm text-[var(--color-text-secondary)]">ساعات اللعب
            <input type="number" min="0" max="100000" step="0.5" value={hours} onChange={(event) => setHours(Math.max(0, Number(event.target.value)))} className="mt-2 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-primary)] p-3 text-white" />
          </label>
          <label className="block text-sm text-[var(--color-text-secondary)]">مراجعتك
            <textarea rows={5} maxLength={5000} value={review} onChange={(event) => setReview(event.target.value)} placeholder="اكتب رأيك باللعبة..." className="mt-2 w-full resize-y rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-primary)] p-3 text-white" />
          </label>
          {message && <p role="status" className="text-sm text-[var(--color-accent)]">{message}</p>}
          <button onClick={saveEntry} disabled={saving} className="w-full rounded-lg bg-[var(--color-accent)] py-3 font-bold text-black disabled:opacity-50">{saving ? "جاري الحفظ..." : "حفظ في مكتبتي"}</button>
          {entry && <button onClick={removeEntry} disabled={removing} className="w-full rounded-lg border border-red-400/30 py-3 text-sm text-red-300 hover:bg-red-400/10 disabled:opacity-50">{removing ? "جاري الإزالة..." : "إزالة من مكتبتي"}</button>}
        </div>
      </aside>
    </div>
  </main>;
}

export default function GamePage() {
  return <Suspense fallback={<main className="gv-page min-h-screen grid place-items-center text-white">جاري التحميل...</main>}><GameContent /></Suspense>;
}
