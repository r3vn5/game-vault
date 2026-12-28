import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";

const personSelect = { id: true, name: true, image: true } as const;

export async function GET(request: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    const otherId = request.nextUrl.searchParams.get("with");
    if (otherId) {
      const friendship = await db.friendRequest.findFirst({ where: { status: "accepted", OR: [{ senderId: me.id, receiverId: otherId }, { senderId: otherId, receiverId: me.id }] }, select: { id: true } });
      if (!friendship) return NextResponse.json({ error: "المراسلة متاحة للأصدقاء فقط" }, { status: 403 });
      const other = await db.user.findUnique({ where: { id: otherId }, select: personSelect });
      if (!other) return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });
      const messages = await db.directMessage.findMany({
        where: { OR: [{ senderId: me.id, receiverId: otherId }, { senderId: otherId, receiverId: me.id }] },
        orderBy: { createdAt: "asc" }, take: 200,
        select: { id: true, senderId: true, receiverId: true, content: true, createdAt: true, readAt: true },
      });
      await db.directMessage.updateMany({ where: { senderId: otherId, receiverId: me.id, readAt: null }, data: { readAt: new Date() } });
      return NextResponse.json({ other, messages });
    }
    const messages = await db.directMessage.findMany({
      where: { OR: [{ senderId: me.id }, { receiverId: me.id }] },
      orderBy: { createdAt: "desc" }, take: 500,
      select: { id: true, senderId: true, receiverId: true, content: true, createdAt: true, readAt: true },
    });
    const latest = new Map<string, typeof messages[number]>();
    for (const message of messages) {
      const other = message.senderId === me.id ? message.receiverId : message.senderId;
      if (!latest.has(other)) latest.set(other, message);
    }
    const ids = [...latest.keys()];
    const users = await db.user.findMany({ where: { id: { in: ids } }, select: personSelect });
    return NextResponse.json({ conversations: users.map(user => ({ user, lastMessage: latest.get(user.id)! })).sort((a,b) => new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime()) });
  } catch (error) {
    console.error("Messages list error:", error);
    return NextResponse.json({ error: "تعذر تحميل الرسائل" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    const { receiverId, content } = await request.json();
    if (typeof receiverId !== "string" || typeof content !== "string" || !content.trim() || content.length > 2000 || receiverId === me.id) {
      return NextResponse.json({ error: "الرسالة غير صالحة (الحد الأقصى 2000 حرف)" }, { status: 400 });
    }
    const friendship = await db.friendRequest.findFirst({ where: { status: "accepted", OR: [{ senderId: me.id, receiverId }, { senderId: receiverId, receiverId: me.id }] }, select: { id: true } });
    if (!friendship) return NextResponse.json({ error: "يمكنك مراسلة أصدقائك فقط" }, { status: 403 });
    const message = await db.directMessage.create({ data: { senderId: me.id, receiverId, content: content.trim() }, select: { id: true, senderId: true, receiverId: true, content: true, createdAt: true, readAt: true } });
    return NextResponse.json({ message });
  } catch (error) {
    console.error("Send message error:", error);
    return NextResponse.json({ error: "تعذر إرسال الرسالة" }, { status: 500 });
  }
}
