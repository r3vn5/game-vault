import { connection, NextResponse } from "next/server";
import { getRecommendedGames } from "@/lib/games/providers";

export async function GET() {
  // Keep this outside the try/catch: Next uses the connection() rejection as a prerender bailout.
  await connection();
  try {
    const games = await getRecommendedGames();
    return NextResponse.json(
      { games },
      {
        headers: {
          "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
        },
      },
    );
  } catch (error) {
    console.error("Recommendations failed:", error);
    return NextResponse.json(
      { error: "تعذر تحميل الألعاب المقترحة. تأكد من إعدادات IGDB وRAWG." },
      { status: 502 },
    );
  }
}
