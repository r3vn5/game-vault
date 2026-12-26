-- Baseline for the original Game Vault PostgreSQL schema before Prisma migrations existed.
-- This file is marked as applied only after confirming the live schema matches it.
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

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Game_igdbId_key" ON "Game"("igdbId");
CREATE UNIQUE INDEX "UserGame_userId_gameId_key" ON "UserGame"("userId", "gameId");

ALTER TABLE "UserGame" ADD CONSTRAINT "UserGame_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserGame" ADD CONSTRAINT "UserGame_gameId_fkey"
  FOREIGN KEY ("gameId") REFERENCES "Game"("igdbId") ON DELETE CASCADE ON UPDATE CASCADE;
