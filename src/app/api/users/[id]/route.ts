import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getCollections } from "@/lib/profile";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const viewer = await getCurrentUser();
    const user = await db.user.findUnique({
      where: { id },
      select: {
        id: true, name: true, image: true, banner: true, bio: true, favoriteGenre: true,
        library: { include: { game: { select: { id: true, name: true, coverUrl: true, metacritic: true, genres: true } } }, orderBy: { id: "desc" } },
        _count: { select: { followers: true, following: true } },
      },
    });
    if (!user) return NextResponse.json({ error: "الحساب غير موجود" }, { status: 404 });
    const extra = await getCollections(id);
    // Signed-out visitors only see collections when the owner opted in.
    if (!viewer) return NextResponse.json(extra.isPublic ? { user, ...extra, viewer: null } : { user: { ...user, library: [] }, favorites: [], lists: [], isPublic: false, viewer: null });
    const [following, friend] = await Promise.all([
      db.follow.findUnique({ where: { followerId_followingId: { followerId: viewer.id, followingId: id } } }),
      db.friendRequest.findFirst({ where: { status: "accepted", OR: [{ senderId: viewer.id, receiverId: id }, { senderId: id, receiverId: viewer.id }] }, select: { id: true } }),
    ]);
    return NextResponse.json({ user, ...extra, viewer: { id: viewer.id }, isFollowing: !!following, isFriend: !!friend, isSelf: viewer.id === id });
  } catch (error) {
    console.error("Public profile error:", error);
    return NextResponse.json({ error: "تعذر تحميل الملف الشخصي" }, { status: 500 });
  }
}
