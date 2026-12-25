import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: idParam } = await params; // ✅ Next.js 16
    const email = request.nextUrl.searchParams.get("email");
    
    if (!email) {
      return NextResponse.json({ entry: null });
    }

    const gameId = parseInt(idParam);
    if (isNaN(gameId)) {
      return NextResponse.json({ error: "ID غير صالح" }, { status: 400 });
    }

    const user = await db.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ entry: null });
    }

    const entry = await db.userGame.findUnique({
      where: {
        userId_gameId: {
          userId: user.id,
          gameId: gameId,
        },
      },
    });

    return NextResponse.json({ entry });
  } catch (error) {
    console.error("Error fetching user game entry:", error);
    return NextResponse.json({ entry: null });
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: idParam } = await params; // ✅ Next.js 16
    const body = await request.json();
    const { email, rating, hours, review, status } = body;
    const gameId = parseInt(idParam);

    if (!email) {
      return NextResponse.json({ error: "البريد الإلكتروني مطلوب" }, { status: 400 });
    }

    if (isNaN(gameId)) {
      return NextResponse.json({ error: "ID غير صالح" }, { status: 400 });
    }

    const user = await db.user.upsert({
      where: { email },
      update: {},
      create: { email },
    });

    const entry = await db.userGame.upsert({
      where: {
        userId_gameId: {
          userId: user.id,
          gameId: gameId,
        },
      },
      update: {
        rating: rating || null,
        hours: hours || null,
        review: review || null,
        status: status || "backlog",
      },
      create: {
        userId: user.id,
        gameId: gameId,
        rating: rating || null,
        hours: hours || null,
        review: review || null,
        status: status || "backlog",
      },
    });

    return NextResponse.json({ success: true, entry });
  } catch (error) {
    console.error("Error saving user game entry:", error);
    return NextResponse.json({ error: "فشل الحفظ" }, { status: 500 });
  }
}