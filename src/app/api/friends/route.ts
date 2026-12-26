import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";

export async function GET(request: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    const q = request.nextUrl.searchParams.get("q")?.trim();
    if (q) {
      const users = await db.user.findMany({
        where: { id: { not: me.id }, OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ] },
        select: { id: true, name: true, image: true, email: true },
        take: 12,
      });
      const relations = await db.friendRequest.findMany({
        where: { OR: [{ senderId: me.id, receiverId: { in: users.map(u=>u.id) } }, { receiverId: me.id, senderId: { in: users.map(u=>u.id) } }] },
      });
      return NextResponse.json({ users: users.map(user => {
        const relation = relations.find(r => r.senderId === user.id || r.receiverId === user.id);
        return { ...user, relation: relation ? { id: relation.id, status: relation.status, outgoing: relation.senderId === me.id } : null };
      }) });
    }
    const [incoming, outgoing, accepted] = await Promise.all([
      db.friendRequest.findMany({ where: { receiverId: me.id, status: "pending" }, include: { sender: { select: { id: true, name: true, email: true, image: true } } }, orderBy: { createdAt: "desc" } }),
      db.friendRequest.findMany({ where: { senderId: me.id, status: "pending" }, include: { receiver: { select: { id: true, name: true, email: true, image: true } } }, orderBy: { createdAt: "desc" } }),
      db.friendRequest.findMany({ where: { status: "accepted", OR: [{ senderId: me.id }, { receiverId: me.id }] }, include: { sender: { select: { id: true, name: true, email: true, image: true } }, receiver: { select: { id: true, name: true, email: true, image: true } } }, orderBy: { updatedAt: "desc" } }),
    ]);
    return NextResponse.json({ incoming, outgoing, friends: accepted.map(r => r.senderId === me.id ? { requestId: r.id, user: r.receiver } : { requestId: r.id, user: r.sender }) });
  } catch (error) {
    console.error("Friends list error:", error);
    return NextResponse.json({ error: "تعذر جلب قائمة الأصدقاء" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    const { receiverId } = await request.json();
    if (typeof receiverId !== "string" || receiverId === me.id) return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
    const receiver = await db.user.findUnique({ where: { id: receiverId } });
    if (!receiver) return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });
    const existing = await db.friendRequest.findFirst({ where: { OR: [{ senderId: me.id, receiverId }, { senderId: receiverId, receiverId: me.id }] } });
    if (existing) return NextResponse.json({ error: existing.status === "accepted" ? "أنتم أصدقاء بالفعل" : "يوجد طلب صداقة سابق" }, { status: 409 });
    const friendship = await db.friendRequest.create({ data: { senderId: me.id, receiverId } });
    return NextResponse.json({ success: true, friendship });
  } catch (error) {
    console.error("Friend request error:", error);
    return NextResponse.json({ error: "تعذر إرسال الطلب" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    const { requestId, action } = await request.json();
    if (typeof requestId !== "string" || !["accept", "reject"].includes(action)) return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
    const friendship = await db.friendRequest.findFirst({ where: { id: requestId, receiverId: me.id, status: "pending" } });
    if (!friendship) return NextResponse.json({ error: "طلب الصداقة غير موجود" }, { status: 404 });
    if (action === "reject") await db.friendRequest.delete({ where: { id: requestId } });
    else await db.friendRequest.update({ where: { id: requestId }, data: { status: "accepted" } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Friend request update error:", error);
    return NextResponse.json({ error: "تعذر تحديث الطلب" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const me = await getCurrentUser();
    if (!me) return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    const requestId = request.nextUrl.searchParams.get("requestId");
    if (!requestId) return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
    const deleted = await db.friendRequest.deleteMany({ where: { id: requestId, status: "accepted", OR: [{ senderId: me.id }, { receiverId: me.id }] } });
    if (!deleted.count) return NextResponse.json({ error: "الصداقة غير موجودة" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Friend removal error:", error);
    return NextResponse.json({ error: "تعذر إزالة الصديق" }, { status: 500 });
  }
}