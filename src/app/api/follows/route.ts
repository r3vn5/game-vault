import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";

export async function GET(request: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    const type = request.nextUrl.searchParams.get("type") === "followers" ? "followers" : "following";
    const rows = await db.follow.findMany({
      where: type === "followers" ? { followingId: me.id } : { followerId: me.id },
      include: { follower: { select: { id: true, name: true, image: true } }, following: { select: { id: true, name: true, image: true } } },
      orderBy: { createdAt: "desc" }, take: 100,
    });
    return NextResponse.json({ users: rows.map(row => type === "followers" ? row.follower : row.following) });
  } catch (error) {
    console.error("Follow list error:", error);
    return NextResponse.json({ error: "تعذر تحميل المتابعين" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    const { userId } = await request.json();
    if (typeof userId !== "string" || userId === me.id) return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
    if (!await db.user.findUnique({ where: { id: userId }, select: { id: true } })) return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });
    await db.follow.upsert({ where: { followerId_followingId: { followerId: me.id, followingId: userId } }, create: { followerId: me.id, followingId: userId }, update: {} });
    return NextResponse.json({ success: true, following: true });
  } catch (error) {
    console.error("Follow action error:", error);
    return NextResponse.json({ error: "تعذر متابعة المستخدم" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    const userId = request.nextUrl.searchParams.get("userId");
    if (!userId) return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
    await db.follow.deleteMany({ where: { followerId: me.id, followingId: userId } });
    return NextResponse.json({ success: true, following: false });
  } catch (error) {
    console.error("Unfollow error:", error);
    return NextResponse.json({ error: "تعذر إلغاء المتابعة" }, { status: 500 });
  }
}
