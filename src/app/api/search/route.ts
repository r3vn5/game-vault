import { NextRequest, NextResponse } from "next/server";
import { searchAndSaveGames } from "@/lib/games/providers";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const term = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (term.length < 2 || term.length > 80) {
    return NextResponse.json({ games: [], error: term.length > 80 ? "عبارة البحث طويلة جداً." : undefined });
  }

  try {
    const games = await searchAndSaveGames(term);
    return NextResponse.json({
      games,
      sources: { igdb: "IGDB", rawg: "RAWG" },
      attribution: "Game data powered by IGDB and RAWG.",
    }, { headers: { "Cache-Control": "private, max-age=60, stale-while-revalidate=300" } });
  } catch (error) {
    console.error("Game search failed:", error);
    const message = error instanceof Error ? error.message : "تعذر البحث عن الألعاب.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
