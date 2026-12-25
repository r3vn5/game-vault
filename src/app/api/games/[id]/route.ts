import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: idParam } = await params; // ✅ Next.js 16 يتطلب await
    const id = parseInt(idParam);

    if (isNaN(id)) {
      return NextResponse.json({ error: "ID غير صالح", received: idParam }, { status: 400 });
    }

    const game = await db.game.findUnique({
      where: { igdbId: id },
    });

    if (!game) {
      return NextResponse.json({ error: "اللعبة غير موجودة في قاعدة البيانات" }, { status: 404 });
    }

    return NextResponse.json({
      game: {
        ...game,
        genres: JSON.parse(game.genres || "[]"),
        platforms: JSON.parse(game.platforms || "[]"),
        developers: JSON.parse(game.developers || "[]"),
        publishers: JSON.parse(game.publishers || "[]"),
      },
    });
  } catch (error) {
    console.error("Error fetching game:", error);
    return NextResponse.json({ error: "خطأ في الخادم" }, { status: 500 });
  }
}