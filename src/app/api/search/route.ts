import { NextRequest, NextResponse } from "next/server";
import { SEARCH_PAGE, searchAndSaveGames } from "@/lib/games/providers";


export async function GET(request: NextRequest) {
  const term = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (term.length < 2) return NextResponse.json({ games: [] });
  if (term.length > 80) return NextResponse.json({ error: "عبارة البحث طويلة جداً." }, { status: 400 });
  try {
    const page = Math.min(10, Math.max(1, Math.floor(Number(request.nextUrl.searchParams.get("page"))) || 1));
    const games = await searchAndSaveGames(term, page);
    return NextResponse.json({ games, hasMore: games.length === SEARCH_PAGE, sources: { igdb: "IGDB", rawg: "RAWG" } }, {
      headers: { "Cache-Control": "private, max-age=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("Game search failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "تعذر البحث عن الألعاب." }, { status: 502 });
  }
}
