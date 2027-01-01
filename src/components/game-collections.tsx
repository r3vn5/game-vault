"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "@/lib/i18n";

type List = { id: string; name: string; items: { gameId: number }[] };

export default function GameCollections({ gameId }: { gameId: number }) {
  const { tr } = useLang();
  const [favorite, setFavorite] = useState(false);
  const [lists, setLists] = useState<List[] | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/profile"), fetch("/api/lists")])
      .then(async ([p, l]) => {
        if (!p.ok || !l.ok) return;
        const [profile, data] = await Promise.all([p.json(), l.json()]);
        if (!active) return;
        setFavorite(profile.favorites.some((f: { gameId: number }) => f.gameId === gameId));
        setLists(data.lists);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [gameId]);

  if (!lists) return null;

  async function send(url: string, method: string, on: boolean, listId?: string) {
    setMessage("");
    const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gameId, on, listId }) });
    if (!response.ok) {
      setMessage(response.status === 409 ? tr("المفضلة ممتلئة (4 ألعاب). أزل واحدة أولاً.", "Favorites are full (4). Remove one first.") : tr("تعذر الحفظ", "Couldn't save"));
      return false;
    }
    return true;
  }

  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-5 space-y-3">
      <button type="button" className="lb-btn w-full" onClick={async () => { if (await send("/api/favorites", "POST", !favorite)) setFavorite(!favorite); }}>
        {favorite ? tr("♥ في المفضلة", "♥ In favorites") : tr("♡ أضف للمفضلة", "♡ Add to favorites")}
      </button>
      {lists.map((list) => {
        const has = list.items.some((i) => i.gameId === gameId);
        return (
          <label key={list.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={has} onChange={async () => {
              if (await send("/api/lists", "PATCH", !has, list.id))
                setLists((all) => all!.map((l) => l.id !== list.id ? l : { ...l, items: has ? l.items.filter((i) => i.gameId !== gameId) : [...l.items, { gameId }] }));
            }} />
            {list.name}
          </label>
        );
      })}
      {!lists.length && <Link href="/profile" className="text-xs underline">{tr("أنشئ قائمة من ملفك الشخصي", "Create a list from your profile")}</Link>}
      {message && <p role="status" className="text-xs">{message}</p>}
    </section>
  );
}
