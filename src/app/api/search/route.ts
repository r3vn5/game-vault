import { NextRequest, NextResponse } from "next/server";
import { searchAndSaveGames } from "@/lib/games/providers";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const term = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (term.length < 2) return NextResponse.json({ games: [] });
  if (term.length > 80) return NextResponse.json({ error: "عبارة البحث طويلة جداً." }, { status: 400 });
  try {
    const games = await searchAndSaveGames(term);
    return NextResponse.json({ games, sources: { igdb: "IGDB", rawg: "RAWG" } }, {
      headers: { "Cache-Control": "private, max-age=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("Game search failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "تعذر البحث عن الألعاب." }, { status: 502 });
  }
}
