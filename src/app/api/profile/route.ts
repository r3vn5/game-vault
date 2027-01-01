import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getCollections } from "@/lib/profile";

export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });

    const user = await db.user.findUnique({
      where: { id: currentUser.id },
      include: { library: { include: { game: true }, orderBy: { id: "desc" } } },
    });
    return NextResponse.json({ user, ...(await getCollections(currentUser.id)) });
  } catch (error) {
    console.error("Profile fetch error:", error);
    return NextResponse.json({ error: "تعذر جلب الملف الشخصي" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });

    const body = await request.json();
    if (typeof body.isPublic === "boolean") {
      await db.profileSettings.upsert({ where: { userId: currentUser.id }, create: { userId: currentUser.id, isPublic: body.isPublic }, update: { isPublic: body.isPublic } });
      return NextResponse.json({ success: true });
    }
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : null;
    const image = typeof body.image === "string" ? body.image : null;
    const banner = typeof body.banner === "string" ? body.banner : null;
    const bio = typeof body.bio === "string" ? body.bio.trim().slice(0, 500) : null;
    const favoriteGenre = typeof body.favoriteGenre === "string" ? body.favoriteGenre.trim().slice(0, 80) : null;

    for (const url of [image, banner]) {
      if (url && (!url.startsWith("https://") || url.length > 2048)) {
        return NextResponse.json({ error: "رابط صورة غير صالح" }, { status: 400 });
      }
    }

    const user = await db.user.update({
      where: { id: currentUser.id },
      data: { name, image, banner, bio, favoriteGenre },
    });
    return NextResponse.json({ success: true, user });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: "فشل حفظ البيانات" }, { status: 500 });
  }
}