import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

type RawgGame = {
  id: number;
  name: string;
  description: string;
  released: string;
  background_image: string;
  rating: number;
  metacritic: number;
  genres: { name: string }[];
  platforms: { platform: { name: string } }[];
  developers: { name: string }[];
  publishers: { name: string }[];
};

export async function GET(request: NextRequest) {
  const term = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (term.length < 2) {
    return NextResponse.json({ games: [] });
  }

  try {
    const rawgKey = process.env.RAWG_API_KEY;
    if (!rawgKey) {
      throw new Error("مفتاح RAWG_API_KEY غير موجود في ملف .env");
    }

    const response = await fetch(
      `https://api.rawg.io/api/games?key=${rawgKey}&search=${encodeURIComponent(term)}&page_size=20`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error("فشل الاتصال بـ RAWG API");
    }

    const data = await response.json();
    const results: RawgGame[] = data.results || [];

    const games = await Promise.all(
      results.filter((game) => game.name).map(async (game) => {
        const coverUrl = game.background_image || null;
        
        const cleanDescription = game.description 
          ? game.description.replace(/<[^>]*>/g, '').substring(0, 500)
          : null;

        const saved = await db.game.upsert({
          where: { igdbId: game.id },
          create: {
            igdbId: game.id,
            name: game.name,
            summary: cleanDescription,
            description: cleanDescription,
            releaseDate: game.released ? new Date(game.released) : null,
            coverUrl,
            backgroundImage: game.background_image || null,
            rating: game.rating || null,
            metacritic: game.metacritic || null,
            genres: JSON.stringify(game.genres?.map((g) => g.name) || []),
            platforms: JSON.stringify(game.platforms?.map((p) => p.platform.name) || []),
            developers: JSON.stringify(game.developers?.map((d) => d.name) || []),
            publishers: JSON.stringify(game.publishers?.map((p) => p.name) || []),
          },
          update: {
            name: game.name,
            summary: cleanDescription,
            description: cleanDescription,
            releaseDate: game.released ? new Date(game.released) : null,
            coverUrl,
            backgroundImage: game.background_image || null,
            rating: game.rating || null,
            metacritic: game.metacritic || null,
            genres: JSON.stringify(game.genres?.map((g) => g.name) || []),
            platforms: JSON.stringify(game.platforms?.map((p) => p.platform.name) || []),
            developers: JSON.stringify(game.developers?.map((d) => d.name) || []),
            publishers: JSON.stringify(game.publishers?.map((p) => p.name) || []),
          },
        });

        return {
          id: saved.igdbId,
          name: saved.name,
          summary: saved.summary,
          description: saved.description,
          releaseDate: saved.releaseDate?.toISOString() ?? null,
          coverUrl: saved.coverUrl,
          backgroundImage: saved.backgroundImage,
          rating: saved.rating,
          metacritic: saved.metacritic,
          genres: JSON.parse(saved.genres || "[]"),
        };
      })
    );

    return NextResponse.json({ games });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "حدث خطأ بالخادم." },
      { status: 500 }
    );
  }
}