import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";

export async function GET() {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "سجّل الدخول حتى تشوف نشاط أصدقائك." }, { status: 401 });

    const friendships = await db.friendRequest.findMany({
      where: { status: "accepted", OR: [{ senderId: me.id }, { receiverId: me.id }] },
      select: { senderId: true, receiverId: true },
    });
    const friendIds = friendships.map((friendship) =>
      friendship.senderId === me.id ? friendship.receiverId : friendship.senderId
    );

    if (!friendIds.length) return NextResponse.json({ activities: [], friendsCount: 0 });

    const entries = await db.userGame.findMany({
      where: { userId: { in: friendIds }, status: "completed" },
      include: {
        user: { select: { id: true, name: true, image: true } },
        game: { select: { id: true, name: true, coverUrl: true, releaseDate: true } },
      },
      orderBy: { id: "desc" },
      take: 40,
    });

    return NextResponse.json({
      friendsCount: friendIds.length,
      activities: entries.map((entry) => ({
        id: entry.id,
        status: entry.status,
        rating: entry.rating,
        hours: entry.hours,
        review: entry.review,
        user: entry.user,
        game: entry.game,
      })),
    });
  } catch (error) {
    console.error("Home feed error:", error);
    return NextResponse.json({ error: "تعذر تحميل نشاط الأصدقاء حالياً." }, { status: 500 });
  }
}
