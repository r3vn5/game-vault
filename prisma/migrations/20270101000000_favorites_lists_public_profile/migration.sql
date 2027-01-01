-- Additive only: new tables, no changes to existing tables or data.
CREATE TABLE "ProfileSettings" (
  "userId" TEXT NOT NULL,
  "isPublic" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "ProfileSettings_pkey" PRIMARY KEY ("userId"),
  CONSTRAINT "ProfileSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "Favorite" (
  "userId" TEXT NOT NULL,
  "gameId" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Favorite_pkey" PRIMARY KEY ("userId","gameId"),
  CONSTRAINT "Favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Favorite_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "GameList" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GameList_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "GameList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "GameList_userId_idx" ON "GameList"("userId");
CREATE TABLE "GameListItem" (
  "listId" TEXT NOT NULL,
  "gameId" INTEGER NOT NULL,
  CONSTRAINT "GameListItem_pkey" PRIMARY KEY ("listId","gameId"),
  CONSTRAINT "GameListItem_listId_fkey" FOREIGN KEY ("listId") REFERENCES "GameList"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "GameListItem_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
