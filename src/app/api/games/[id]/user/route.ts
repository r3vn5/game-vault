import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Context) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    const { id } = await params;
    const gameId = Number(id);
    if (!Number.isInteger(gameId)) return NextResponse.json({ error: "ID غير صالح" }, { status: 400 });

    const entry = await db.userGame.findUnique({ where: { userId_gameId: { userId: user.id, gameId } } });
    return NextResponse.json({ entry });
  } catch (error) {
    console.error("Library fetch error:", error);
    return NextResponse.json({ error: "تعذر جلب اللعبة" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: Context) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    const { id } = await params;
    const gameId = Number(id);
    if (!Number.isInteger(gameId)) return NextResponse.json({ error: "ID غير صالح" }, { status: 400 });

    const body = await request.json();
    const status = ["completed", "playing", "backlog", "dropped"].includes(body.status) ? body.status : "backlog";
    const rating = body.rating == null ? null : Number(body.rating);
    const hours = body.hours == null ? null : Number(body.hours);
    if (rating !== null && (!Number.isFinite(rating) || rating < 0 || rating > 10)) {
      return NextResponse.json({ error: "التقييم يجب أن يكون بين 0 و10" }, { status: 400 });
    }
    if (hours !== null && (!Number.isFinite(hours) || hours < 0 || hours > 100000)) {
      return NextResponse.json({ error: "عدد الساعات غير صالح" }, { status: 400 });
    }

    const entry = await db.userGame.upsert({
      where: { userId_gameId: { userId: user.id, gameId } },
      update: { rating, hours, review: typeof body.review === "string" ? body.review.slice(0, 5000) : null, status },
      create: { userId: user.id, gameId, rating, hours, review: typeof body.review === "string" ? body.review.slice(0, 5000) : null, status },
    });
    return NextResponse.json({ success: true, entry });
  } catch (error) {
    console.error("Library save error:", error);
    return NextResponse.json({ error: "فشل الحفظ" }, { status: 500 });
  }
}
 
export async function DELETE(_request: NextRequest, { params }: Context) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    const { id } = await params;
    const gameId = Number(id);
    if (!Number.isSafeInteger(gameId) || gameId <= 0) return NextResponse.json({ error: "ID غير صالح" }, { status: 400 });
    const removed = await db.userGame.deleteMany({ where: { userId: user.id, gameId } });
    if (!removed.count) return NextResponse.json({ error: "اللعبة غير موجودة في مكتبتك" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Library removal error:", error);
    return NextResponse.json({ error: "تعذر إزالة اللعبة من مكتبتك" }, { status: 500 });
  }
}
