import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// جلب بيانات المستخدم لهذه اللعبة
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const email = request.nextUrl.searchParams.get("email");
  if (!email) return NextResponse.json({ error: "Email required" }, { status: 400 });

  const gameId = parseInt(params.id);
  
  const entry = await db.userGame.findUnique({
    where: {
      userId_gameId: {
        userId: email, // نستخدم الإيميل كمعرف مؤقت
        gameId: gameId,
      },
    },
  });

  return NextResponse.json({ entry });
}

// حفظ/تحديث بيانات المستخدم للعبة
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    const { email, rating, hours, review, status } = body;
    const gameId = parseInt(params.id);

    if (!email) {
      return NextResponse.json({ error: "البريد الإلكتروني مطلوب" }, { status: 400 });
    }

    // البحث عن المستخدم أو إنشاؤه
    const user = await db.user.upsert({
      where: { email },
      update: {},
      create: { email },
    });

    // حفظ/تحديث entry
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