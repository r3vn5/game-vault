-- Baseline for the existing Game Vault PostgreSQL schema before Prisma migration history existed.
-- Includes FriendRequest because it was created directly on the Neon branch before this baseline.
-- Mark this migration as applied only after prisma migrate diff confirms the live schema matches.

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "name" TEXT,
  "email" TEXT NOT NULL,
  "image" TEXT,
  "banner" TEXT,
  "bio" TEXT,
  "favoriteGenre" TEXT,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Game" (
  "igdbId" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "summary" TEXT,
  "description" TEXT,
  "releaseDate" TIMESTAMP(3),
  "coverUrl" TEXT,
  "backgroundImage" TEXT,
  "rating" DOUBLE PRECISION,
  "metacritic" INTEGER,
  "genres" TEXT,
  "platforms" TEXT,
  "developers" TEXT,
  "publishers" TEXT,
  CONSTRAINT "Game_pkey" PRIMARY KEY ("igdbId")
);

CREATE TABLE "UserGame" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "gameId" INTEGER NOT NULL,
  "status" TEXT NOT NULL,
  "hours" DOUBLE PRECISION,
  "rating" DOUBLE PRECISION,
  "review" TEXT,
  CONSTRAINT "UserGame_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FriendRequest" (
  "id" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "receiverId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FriendRequest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Game_igdbId_key" ON "Game"("igdbId");
CREATE UNIQUE INDEX "UserGame_userId_gameId_key" ON "UserGame"("userId", "gameId");
CREATE UNIQUE INDEX "FriendRequest_senderId_receiverId_key" ON "FriendRequest"("senderId", "receiverId");
CREATE INDEX "FriendRequest_receiverId_status_idx" ON "FriendRequest"("receiverId", "status");
CREATE INDEX "FriendRequest_senderId_status_idx" ON "FriendRequest"("senderId", "status");

ALTER TABLE "UserGame" ADD CONSTRAINT "UserGame_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserGame" ADD CONSTRAINT "UserGame_gameId_fkey"
  FOREIGN KEY ("gameId") REFERENCES "Game"("igdbId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FriendRequest" ADD CONSTRAINT "FriendRequest_senderId_fkey"
  FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FriendRequest" ADD CONSTRAINT "FriendRequest_receiverId_fkey"
  FOREIGN KEY ("receiverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
