import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";

const MAX = 4;

export async function POST(request: NextRequest) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { gameId, on } = await request.json();
  if (!Number.isInteger(gameId)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!on) {
    await db.favorite.deleteMany({ where: { userId: me.id, gameId } });
    return NextResponse.json({ on: false });
  }
  if (!(await db.game.findUnique({ where: { id: gameId }, select: { id: true } }))) return NextResponse.json({ error: "not found" }, { status: 404 });
  const count = await db.favorite.count({ where: { userId: me.id, gameId: { not: gameId } } });
  if (count >= MAX) return NextResponse.json({ error: "full" }, { status: 409 });
  await db.favorite.upsert({ where: { userId_gameId: { userId: me.id, gameId } }, create: { userId: me.id, gameId }, update: {} });
  return NextResponse.json({ on: true });
}
