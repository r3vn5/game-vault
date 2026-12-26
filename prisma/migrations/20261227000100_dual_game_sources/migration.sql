-- Preserve existing RAWG-backed Game rows and UserGame relations.
-- The old column named igdbId was actually storing RAWG ids; it becomes the internal Game id.
ALTER TABLE "Game" RENAME COLUMN "igdbId" TO "id";

-- The old unique index followed the renamed column and now conflicts by name
-- with the new external IGDB identifier index. The primary key already protects id.
DROP INDEX IF EXISTS "Game_igdbId_key";

CREATE SEQUENCE IF NOT EXISTS "Game_id_seq";
SELECT setval('"Game_id_seq"', GREATEST(COALESCE((SELECT MAX("id") FROM "Game"), 0) + 1, 1), false);
ALTER TABLE "Game" ALTER COLUMN "id" SET DEFAULT nextval('"Game_id_seq"');
ALTER SEQUENCE "Game_id_seq" OWNED BY "Game"."id";

ALTER TABLE "Game"
  ADD COLUMN "igdbId" INTEGER,
  ADD COLUMN "rawgId" INTEGER,
  ADD COLUMN "slug" TEXT,
  ADD COLUMN "igdbRating" DOUBLE PRECISION,
  ADD COLUMN "igdbRatingCount" INTEGER,
  ADD COLUMN "igdbAggregatedRating" DOUBLE PRECISION,
  ADD COLUMN "igdbAggregatedRatingCount" INTEGER,
  ADD COLUMN "rawgRating" DOUBLE PRECISION,
  ADD COLUMN "rawgRatingCount" INTEGER,
  ADD COLUMN "metacriticUrl" TEXT,
  ADD COLUMN "screenshots" TEXT,
  ADD COLUMN "artworks" TEXT,
  ADD COLUMN "videos" TEXT,
  ADD COLUMN "themes" TEXT,
  ADD COLUMN "gameModes" TEXT,
  ADD COLUMN "playerPerspectives" TEXT,
  ADD COLUMN "gameEngines" TEXT,
  ADD COLUMN "ageRating" TEXT,
  ADD COLUMN "franchises" TEXT,
  ADD COLUMN "collections" TEXT,
  ADD COLUMN "websites" TEXT,
  ADD COLUMN "playtime" INTEGER;

-- Existing rows came from RAWG; preserve their IDs and current rating values.
UPDATE "Game" SET "rawgId" = "id", "rawgRating" = "rating" WHERE "rawgId" IS NULL;

CREATE UNIQUE INDEX "Game_igdbId_key" ON "Game"("igdbId");
CREATE UNIQUE INDEX "Game_rawgId_key" ON "Game"("rawgId");
