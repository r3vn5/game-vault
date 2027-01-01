import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";

const unauthorized = () => NextResponse.json({ error: "unauthorized" }, { status: 401 });
const bad = () => NextResponse.json({ error: "invalid" }, { status: 400 });

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return unauthorized();
  const lists = await db.gameList.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, include: { items: { select: { gameId: true } } } });
  return NextResponse.json({ lists });
}

export async function POST(request: NextRequest) {
  const me = await getCurrentUser();
  if (!me) return unauthorized();
  const body = await request.json();
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
  if (!name) return bad();
  const list = await db.gameList.create({ data: { userId: me.id, name } });
  return NextResponse.json({ list });
}

/** Add or remove a game in one of the caller's lists. */
export async function PATCH(request: NextRequest) {
  const me = await getCurrentUser();
  if (!me) return unauthorized();
  const { listId, gameId, on } = await request.json();
  if (typeof listId !== "string" || !Number.isInteger(gameId)) return bad();
  const owned = await db.gameList.findFirst({ where: { id: listId, userId: me.id }, select: { id: true } });
  if (!owned) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (on) {
    if (!(await db.game.findUnique({ where: { id: gameId }, select: { id: true } }))) return bad();
    await db.gameListItem.upsert({ where: { listId_gameId: { listId, gameId } }, create: { listId, gameId }, update: {} });
  } else await db.gameListItem.deleteMany({ where: { listId, gameId } });
  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const me = await getCurrentUser();
  if (!me) return unauthorized();
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return bad();
  await db.gameList.deleteMany({ where: { id, userId: me.id } });
  return NextResponse.json({ success: true });
}
