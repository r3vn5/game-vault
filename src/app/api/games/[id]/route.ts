import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getRawgDetails } from "@/lib/games/providers";

type Context = { params: Promise<{ id: string }> };
const parse = (value: string | null) => {
  try { return value ? JSON.parse(value) : []; } catch { return []; }
};

export async function GET(_request: NextRequest, { params }: Context) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json({ error: "معرّف اللعبة غير صالح." }, { status: 400 });
    }

    const game = await db.game.findUnique({ where: { id } });
    if (!game) return NextResponse.json({ error: "اللعبة غير موجودة." }, { status: 404 });

    let rawgDetails: Awaited<ReturnType<typeof getRawgDetails>> | null = null;
    if (game.rawgId && process.env.RAWG_API_KEY) {
      try { rawgDetails = await getRawgDetails(game.rawgId); }
      catch (error) { console.warn("RAWG detail enrichment skipped:", error); }
    }

    const screenshots = parse(game.screenshots);
    const artworks = parse(game.artworks);
    const videos = parse(game.videos);
    const websites = parse(game.websites);

    return NextResponse.json({
      game: {
        id: game.id,
        igdbId: game.igdbId,
        rawgId: game.rawgId,
        slug: game.slug,
        name: game.name,
        summary: game.summary,
        description: rawgDetails?.description?.replace(/<[^>]*>/g, " ").replace(/\\s+/g, " ").trim() || game.description,
        releaseDate: game.releaseDate?.toISOString() ?? null,
        coverUrl: game.coverUrl,
        backgroundImage: rawgDetails?.background_image_additional || game.backgroundImage,
        rating: game.rating,
        metacritic: game.metacritic,
        metacriticUrl: rawgDetails?.metacritic_url || game.metacriticUrl,
        igdbRating: game.igdbRating,
        igdbRatingCount: game.igdbRatingCount,
        igdbAggregatedRating: game.igdbAggregatedRating,
        igdbAggregatedRatingCount: game.igdbAggregatedRatingCount,
        rawgRating: game.rawgRating,
        rawgRatingCount: game.rawgRatingCount,
        genres: parse(game.genres),
        platforms: parse(game.platforms),
        developers: parse(game.developers),
        publishers: parse(game.publishers),
        screenshots,
        artworks,
        videos,
        themes: parse(game.themes),
        gameModes: parse(game.gameModes),
        playerPerspectives: parse(game.playerPerspectives),
        gameEngines: parse(game.gameEngines),
        ageRating: parse(game.ageRating),
        franchises: parse(game.franchises),
        collections: parse(game.collections),
        websites,
        playtime: rawgDetails?.playtime ?? game.playtime,
        esrbRating: rawgDetails?.esrb_rating?.name ?? null,
        sources: {
          igdb: game.igdbId ? `https://www.igdb.com/games/${game.slug || game.igdbId}` : null,
          rawg: game.rawgId ? `https://rawg.io/games/${game.slug || game.rawgId}` : null,
          metacritic: rawgDetails?.metacritic_url || game.metacriticUrl,
        },
      },
    }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch (error) {
    console.error("Game detail fetch failed:", error);
    return NextResponse.json({ error: "تعذر تحميل تفاصيل اللعبة." }, { status: 500 });
  }
}
