import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, name, image, banner, bio, favoriteGenre } = body;

    if (!email) {
      return NextResponse.json({ error: "البريد الإلكتروني مطلوب" }, { status: 400 });
    }

    const user = await db.user.upsert({
      where: { email },
      update: { name, image, banner, bio, favoriteGenre },
      create: { email, name, image, banner, bio, favoriteGenre },
    });

    return NextResponse.json({ success: true, user });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json({ error: "فشل حفظ البيانات" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const email = request.nextUrl.searchParams.get("email");
    
    if (!email) {
      return NextResponse.json({ user: null });
    }

    const user = await db.user.findUnique({
      where: { email },
      include: {
        library: {
          include: { game: true },
          orderBy: { id: "desc" },
        },
      },
    });

    return NextResponse.json({ user });
  } catch (error) {
    console.error("Profile fetch error:", error);
    return NextResponse.json({ user: null });
  }
}