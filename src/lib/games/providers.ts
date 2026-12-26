import { db } from "@/lib/db";

type IgdbGame = {
  id: number;
  name: string;
  slug?: string;
  summary?: string;
  storyline?: string;
  first_release_date?: number;
  cover?: { image_id: string };
  artworks?: { image_id: string }[];
  screenshots?: { image_id: string }[];
  genres?: { name: string }[];
  themes?: { name: string }[];
  platforms?: { name: string }[];
  involved_companies?: { company?: { name: string }; developer?: boolean; publisher?: boolean }[];
  game_modes?: { name: string }[];
  player_perspectives?: { name: string }[];
  game_engines?: { name: string }[];
  age_ratings?: { rating?: number; category?: number }[];
  aggregated_rating?: number;
  aggregated_rating_count?: number;
  rating?: number;
  rating_count?: number;
  videos?: { video_id: string; name?: string }[];
  websites?: { url: string; category?: number }[];
  franchises?: { name: string }[];
  collections?: { name: string }[];
  similar_games?: { id: number; name: string; cover?: { image_id: string } }[];
};

type RawgGame = {
  id: number;
  slug?: string;
  name: string;
  released?: string;
  background_image?: string;
  rating?: number;
  ratings_count?: number;
  metacritic?: number;
  metacritic_url?: string;
  playtime?: number;
  platforms?: { platform?: { name?: string } }[];
  genres?: { name: string }[];
  developers?: { name: string }[];
  publishers?: { name: string }[];
  esrb_rating?: { name?: string } | null;
};

let igdbToken: { value: string; expiresAt: number } | null = null;

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}. Add it to Vercel and .env.local.`);
  return value;
}

async function getIgdbToken() {
  if (igdbToken && igdbToken.expiresAt > Date.now() + 60_000) return igdbToken.value;
  const clientId = requiredEnv("IGDB_CLIENT_ID");
  const clientSecret = requiredEnv("IGDB_CLIENT_SECRET");
  const url = new URL("https://id.twitch.tv/oauth2/token");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("client_secret", clientSecret);
  url.searchParams.set("grant_type", "client_credentials");
  const response = await fetch(url, { method: "POST", cache: "no-store" });
  if (!response.ok) throw new Error("IGDB authentication failed. Check IGDB_CLIENT_ID and IGDB_CLIENT_SECRET.");
  const payload = await response.json() as { access_token: string; expires_in: number };
  igdbToken = { value: payload.access_token, expiresAt: Date.now() + payload.expires_in * 1000 };
  return payload.access_token;
}

function imageUrl(imageId?: string, size = "t_720p") {
  return imageId ? `https://images.igdb.com/igdb/image/upload/${size}/${imageId}.jpg` : null;
}

function cleanText(value?: string | null) {
  return value?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() || null;
}

function normalizeName(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
}

async function igdbRequest<T>(endpoint: string, body: string): Promise<T> {
  const token = await getIgdbToken();
  const response = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: "POST",
    headers: {
      "Client-ID": requiredEnv("IGDB_CLIENT_ID"),
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "text/plain",
    },
    body,
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`IGDB request failed (${response.status}).`);
  return response.json() as Promise<T>;
}

async function rawgSearch(term: string): Promise<RawgGame[]> {
  const key = process.env.RAWG_API_KEY;
  if (!key) throw new Error("Missing RAWG_API_KEY. Add your RAWG key to Vercel and .env.local.");
  const url = new URL("https://api.rawg.io/api/games");
  url.searchParams.set("key", key);
  url.searchParams.set("search", term);
  url.searchParams.set("search_precise", "true");
  url.searchParams.set("page_size", "30");
  const response = await fetch(url, { next: { revalidate: 3600 } });
  if (!response.ok) throw new Error(`RAWG request failed (${response.status}). Check RAWG_API_KEY.`);
  const payload = await response.json() as { results?: RawgGame[] };
  return payload.results ?? [];
}

function matchRawg(game: IgdbGame, candidates: RawgGame[]) {
  const target = normalizeName(game.name);
  const exact = candidates.find((candidate) => normalizeName(candidate.name) === target);
  if (exact) return exact;
  const close = candidates.find((candidate) => {
    const name = normalizeName(candidate.name);
    return name.length > 4 && target.length > 4 && (name.includes(target) || target.includes(name));
  });
  return close ?? null;
}

export async function searchAndSaveGames(term: string) {
  const safeTerm = term.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\r\n]/g, " ");
  const fields = [
    "name", "slug", "summary", "storyline", "first_release_date", "cover.image_id",
    "artworks.image_id", "screenshots.image_id", "genres.name", "themes.name",
    "platforms.name", "involved_companies.company.name", "involved_companies.developer",
    "involved_companies.publisher", "game_modes.name", "player_perspectives.name",
    "game_engines.name", "age_ratings.rating", "age_ratings.category",
    "aggregated_rating", "aggregated_rating_count", "rating", "rating_count",
    "videos.video_id", "videos.name", "websites.url", "websites.category",
    "franchises.name", "collections.name", "similar_games.id", "similar_games.name",
    "similar_games.cover.image_id",
  ].join(",");
  const [igdbGames, rawgGames] = await Promise.all([
    igdbRequest<IgdbGame[]>("games", `search "${safeTerm}"; fields ${fields}; limit 24;`),
    rawgSearch(term),
  ]);

  const games = await Promise.all(igdbGames.map(async (game) => {
    const rawg = matchRawg(game, rawgGames);
    const developers = game.involved_companies?.filter((entry) => entry.developer).map((entry) => entry.company?.name).filter(Boolean) ?? [];
    const publishers = game.involved_companies?.filter((entry) => entry.publisher).map((entry) => entry.company?.name).filter(Boolean) ?? [];
    const releaseDate = game.first_release_date ? new Date(game.first_release_date * 1000) : rawg?.released ? new Date(rawg.released) : null;
    const saved = await db.game.upsert({
      where: { igdbId: game.id },
      create: {
        name: game.name,
        igdbId: game.id,
        rawgId: rawg?.id ?? null,
        slug: game.slug ?? null,
        summary: cleanText(game.summary) ?? cleanText(game.storyline),
        description: cleanText(game.storyline) ?? null,
        releaseDate,
        coverUrl: imageUrl(game.cover?.image_id, "t_cover_big") ?? rawg?.background_image ?? null,
        backgroundImage: imageUrl(game.artworks?.[0]?.image_id) ?? imageUrl(game.screenshots?.[0]?.image_id) ?? rawg?.background_image ?? null,
        rating: rawg?.rating ?? null,
        metacritic: rawg?.metacritic ?? null,
        genres: JSON.stringify(game.genres?.map((item) => item.name) ?? rawg?.genres?.map((item) => item.name) ?? []),
        platforms: JSON.stringify(game.platforms?.map((item) => item.name) ?? rawg?.platforms?.map((item) => item.platform?.name).filter(Boolean) ?? []),
        developers: JSON.stringify(developers.length ? developers : rawg?.developers?.map((item) => item.name) ?? []),
        publishers: JSON.stringify(publishers.length ? publishers : rawg?.publishers?.map((item) => item.name) ?? []),
        igdbRating: game.rating ?? null,
        igdbRatingCount: game.rating_count ?? null,
        igdbAggregatedRating: game.aggregated_rating ?? null,
        igdbAggregatedRatingCount: game.aggregated_rating_count ?? null,
        rawgRating: rawg?.rating ?? null,
        rawgRatingCount: rawg?.ratings_count ?? null,
        metacriticUrl: rawg?.metacritic_url ?? null,
        screenshots: JSON.stringify((game.screenshots ?? []).map((item) => imageUrl(item.image_id)).filter(Boolean)),
        artworks: JSON.stringify((game.artworks ?? []).map((item) => imageUrl(item.image_id)).filter(Boolean)),
        videos: JSON.stringify(game.videos ?? []),
        themes: JSON.stringify(game.themes?.map((item) => item.name) ?? []),
        gameModes: JSON.stringify(game.game_modes?.map((item) => item.name) ?? []),
        playerPerspectives: JSON.stringify(game.player_perspectives?.map((item) => item.name) ?? []),
        gameEngines: JSON.stringify(game.game_engines?.map((item) => item.name) ?? []),
        ageRating: JSON.stringify(game.age_ratings ?? (rawg?.esrb_rating ? [rawg.esrb_rating.name] : [])),
        franchises: JSON.stringify(game.franchises?.map((item) => item.name) ?? []),
        collections: JSON.stringify(game.collections?.map((item) => item.name) ?? []),
        websites: JSON.stringify(game.websites ?? []),
        playtime: rawg?.playtime ?? null,
      },
      update: {
        rawgId: rawg?.id ?? undefined,
        slug: game.slug ?? undefined,
        summary: cleanText(game.summary) ?? cleanText(game.storyline) ?? undefined,
        description: cleanText(game.storyline) ?? undefined,
        releaseDate: releaseDate ?? undefined,
        coverUrl: imageUrl(game.cover?.image_id, "t_cover_big") ?? rawg?.background_image ?? undefined,
        backgroundImage: imageUrl(game.artworks?.[0]?.image_id) ?? imageUrl(game.screenshots?.[0]?.image_id) ?? rawg?.background_image ?? undefined,
        rating: rawg?.rating ?? undefined,
        metacritic: rawg?.metacritic ?? undefined,
        genres: JSON.stringify(game.genres?.map((item) => item.name) ?? rawg?.genres?.map((item) => item.name) ?? []),
        platforms: JSON.stringify(game.platforms?.map((item) => item.name) ?? rawg?.platforms?.map((item) => item.platform?.name).filter(Boolean) ?? []),
        developers: JSON.stringify(developers.length ? developers : rawg?.developers?.map((item) => item.name) ?? []),
        publishers: JSON.stringify(publishers.length ? publishers : rawg?.publishers?.map((item) => item.name) ?? []),
        igdbRating: game.rating ?? null,
        igdbRatingCount: game.rating_count ?? null,
        igdbAggregatedRating: game.aggregated_rating ?? null,
        igdbAggregatedRatingCount: game.aggregated_rating_count ?? null,
        rawgRating: rawg?.rating ?? null,
        rawgRatingCount: rawg?.ratings_count ?? null,
        metacriticUrl: rawg?.metacritic_url ?? null,
        screenshots: JSON.stringify((game.screenshots ?? []).map((item) => imageUrl(item.image_id)).filter(Boolean)),
        artworks: JSON.stringify((game.artworks ?? []).map((item) => imageUrl(item.image_id)).filter(Boolean)),
        videos: JSON.stringify(game.videos ?? []),
        themes: JSON.stringify(game.themes?.map((item) => item.name) ?? []),
        gameModes: JSON.stringify(game.game_modes?.map((item) => item.name) ?? []),
        playerPerspectives: JSON.stringify(game.player_perspectives?.map((item) => item.name) ?? []),
        gameEngines: JSON.stringify(game.game_engines?.map((item) => item.name) ?? []),
        ageRating: JSON.stringify(game.age_ratings ?? (rawg?.esrb_rating ? [rawg.esrb_rating.name] : [])),
        franchises: JSON.stringify(game.franchises?.map((item) => item.name) ?? []),
        collections: JSON.stringify(game.collections?.map((item) => item.name) ?? []),
        websites: JSON.stringify(game.websites ?? []),
        playtime: rawg?.playtime ?? undefined,
      },
    });
    return {
      id: saved.id,
      igdbId: saved.igdbId,
      name: saved.name,
      summary: saved.summary,
      releaseDate: saved.releaseDate?.toISOString() ?? null,
      coverUrl: saved.coverUrl,
      rating: saved.rating,
      metacritic: saved.metacritic,
      igdbRating: saved.igdbRating,
      rawgRating: saved.rawgRating,
      genres: JSON.parse(saved.genres || "[]"),
    };
  }));
  return games;
}

export async function getRawgDetails(rawgId: number) {
  const key = requiredEnv("RAWG_API_KEY");
  const url = new URL(`https://api.rawg.io/api/games/${rawgId}`);
  url.searchParams.set("key", key);
  const response = await fetch(url, { next: { revalidate: 3600 } });
  if (!response.ok) throw new Error(`RAWG details request failed (${response.status}).`);
  return response.json() as Promise<{
    description?: string; background_image_additional?: string; website?: string;
    metacritic_url?: string; metacritic_platforms?: { metascore: number; url: string; platform?: { name?: string } }[];
    esrb_rating?: { name?: string }; playtime?: number;
  }>;
}
