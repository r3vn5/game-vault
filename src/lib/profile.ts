import { db } from "@/lib/db";

const game = { select: { id: true, name: true, coverUrl: true, metacritic: true, genres: true } } as const;

export async function getCollections(userId: string) {
  const [favorites, lists, settings] = await Promise.all([
    db.favorite.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, include: { game } }),
    db.gameList.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include: { items: { include: { game } } } }),
    db.profileSettings.findUnique({ where: { userId } }),
  ]);
  return { favorites, lists, isPublic: settings?.isPublic ?? false };
}
