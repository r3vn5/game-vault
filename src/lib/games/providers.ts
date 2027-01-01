import { db } from "@/lib/db";

type IgdbGame = {
  follows?: number;
  id: number; name: string; slug?: string; summary?: string; storyline?: string;
  first_release_date?: number; cover?: { image_id: string }; artworks?: { image_id: string }[];
  screenshots?: { image_id: string }[]; genres?: { name: string }[]; themes?: { name: string }[];
  platforms?: { name: string }[];
  involved_companies?: { company?: { name: string }; developer?: boolean; publisher?: boolean }[];
  game_modes?: { name: string }[]; player_perspectives?: { name: string }[]; game_engines?: { name: string }[];
  age_ratings?: { rating?: number; category?: number }[];
  aggregated_rating?: number; aggregated_rating_count?: number; rating?: number; rating_count?: number;
  videos?: { video_id: string; name?: string }[]; websites?: { url: string; category?: number }[];
  franchises?: { name: string }[]; collections?: { name: string }[];
};
type RawgGame = {
  id: number; name: string; released?: string; background_image?: string; rating?: number;
  ratings_count?: number; metacritic?: number; metacritic_url?: string; playtime?: number;
  platforms?: { platform?: { name?: string } }[]; genres?: { name: string }[];
  developers?: { name: string }[]; publishers?: { name: string }[]; esrb_rating?: { name?: string } | null;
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
  const url = new URL("https://id.twitch.tv/oauth2/token");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("client_secret", requiredEnv("IGDB_CLIENT_SECRET"));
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
    headers: { "Client-ID": requiredEnv("IGDB_CLIENT_ID"), Authorization: `Bearer ${token}`, Accept: "application/json", "Content-Type": "text/plain" },
    body, cache: "no-store",
  });
  if (!response.ok) throw new Error(`IGDB request failed (${response.status}).`);
  return response.json() as Promise<T>;
}
async function rawgSearch(term: string, page = 1): Promise<RawgGame[]> {
  const url = new URL("https://api.rawg.io/api/games");
  url.searchParams.set("key", requiredEnv("RAWG_API_KEY"));
  url.searchParams.set("search", term);
  url.searchParams.set("search_precise", "true");
  url.searchParams.set("page_size", "40");
  url.searchParams.set("page", String(page));
  const response = await fetch(url, { next: { revalidate: 3600 } });
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`RAWG request failed (${response.status}). Check RAWG_API_KEY.`);
  const payload = await response.json() as { results?: RawgGame[] };
  return payload.results ?? [];
}
function matchRawg(game: IgdbGame, candidates: RawgGame[], usedIds: Set<number>) {
  const target = normalizeName(game.name);
  const exact = candidates.find((candidate) => !usedIds.has(candidate.id) && normalizeName(candidate.name) === target);
  if (exact) { usedIds.add(exact.id); return exact; }
  return null;
}

export const SEARCH_PAGE = 40;

export async function searchAndSaveGames(term: string, page = 1) {
  const safeTerm = term.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\r\n]/g, " ");
  const fields = [
    "name", "slug", "summary", "storyline", "first_release_date", "cover.image_id", "artworks.image_id",
    "screenshots.image_id", "genres.name", "themes.name", "platforms.name",
    "involved_companies.company.name", "involved_companies.developer", "involved_companies.publisher",
    "game_modes.name", "player_perspectives.name", "game_engines.name", "age_ratings.rating", "age_ratings.category",
    "aggregated_rating", "aggregated_rating_count", "rating", "rating_count", "videos.video_id", "videos.name",
    "websites.url", "websites.category", "franchises.name", "collections.name",
  ].join(",");
  const [igdbGames, rawgGames] = await Promise.all([
    igdbRequest<IgdbGame[]>("games", `search "${safeTerm}"; fields ${fields}; limit ${SEARCH_PAGE}; offset ${(page - 1) * SEARCH_PAGE};`),
    rawgSearch(term, page),
  ]);
  const usedRawgIds = new Set<number>();
  // Look up a limited number of unmatched titles one by one to fill in more Metacritic scores.
  const names = new Set(rawgGames.map((item) => normalizeName(item.name)));
  const missing = igdbGames.filter((game) => !names.has(normalizeName(game.name))).slice(0, 10);
  const extra = await Promise.all(missing.map((game) => rawgSearch(game.name).catch(() => [])));
  extra.forEach((found) => rawgGames.push(...found));
  const saveOne = async (game: IgdbGame) => {
    let rawg = matchRawg(game, rawgGames, usedRawgIds);
    // Reuse legacy RAWG-only rows instead of inserting a second row with the same unique rawgId.
    if (rawg) {
      const [existingByRawg, existingByIgdb] = await Promise.all([
        db.game.findUnique({ where: { rawgId: rawg.id }, select: { id: true, igdbId: true } }),
        db.game.findUnique({ where: { igdbId: game.id }, select: { id: true } }),
      ]);
      if (existingByRawg && existingByIgdb && existingByRawg.id !== existingByIgdb.id) {
        // Both IDs already belong to different rows; don't violate the RAWG unique constraint.
        rawg = null;
      } else if (existingByRawg && !existingByIgdb && !existingByRawg.igdbId) {
        // Link the existing RAWG row to IGDB; the following upsert will enrich that same row.
        await db.game.update({ where: { id: existingByRawg.id }, data: { igdbId: game.id } });
      } else if (existingByRawg && existingByRawg.igdbId !== game.id) {
        rawg = null;
      }
    }
    const developers = game.involved_companies?.filter((item) => item.developer).map((item) => item.company?.name).filter(Boolean) ?? [];
    const publishers = game.involved_companies?.filter((item) => item.publisher).map((item) => item.company?.name).filter(Boolean) ?? [];
    const releaseDate = game.first_release_date ? new Date(game.first_release_date * 1000) : rawg?.released ? new Date(rawg.released) : null;
    const genres = game.genres?.map((item) => item.name) ?? rawg?.genres?.map((item) => item.name) ?? [];
    const platforms = game.platforms?.map((item) => item.name) ?? rawg?.platforms?.map((item) => item.platform?.name).filter((item): item is string => Boolean(item)) ?? [];
    const saved = await db.game.upsert({
      where: { igdbId: game.id },
      create: {
        name: game.name, igdbId: game.id, rawgId: rawg?.id ?? null, slug: game.slug ?? null,
        summary: cleanText(game.summary) ?? cleanText(game.storyline), description: cleanText(game.storyline),
        releaseDate, coverUrl: imageUrl(game.cover?.image_id, "t_cover_big") ?? rawg?.background_image ?? null,
        backgroundImage: imageUrl(game.artworks?.[0]?.image_id) ?? imageUrl(game.screenshots?.[0]?.image_id) ?? rawg?.background_image ?? null,
        rating: rawg?.rating ?? null, metacritic: rawg?.metacritic ?? null,
        genres: JSON.stringify(genres), platforms: JSON.stringify(platforms),
        developers: JSON.stringify(developers.length ? developers : rawg?.developers?.map((item) => item.name) ?? []),
        publishers: JSON.stringify(publishers.length ? publishers : rawg?.publishers?.map((item) => item.name) ?? []),
        igdbRating: game.rating ?? null, igdbRatingCount: game.rating_count ?? null,
        igdbAggregatedRating: game.aggregated_rating ?? null, igdbAggregatedRatingCount: game.aggregated_rating_count ?? null,
        rawgRating: rawg?.rating ?? null, rawgRatingCount: rawg?.ratings_count ?? null, metacriticUrl: rawg?.metacritic_url ?? null,
        screenshots: JSON.stringify((game.screenshots ?? []).map((item) => imageUrl(item.image_id)).filter(Boolean)),
        artworks: JSON.stringify((game.artworks ?? []).map((item) => imageUrl(item.image_id)).filter(Boolean)),
        videos: JSON.stringify(game.videos ?? []), themes: JSON.stringify(game.themes?.map((item) => item.name) ?? []),
        gameModes: JSON.stringify(game.game_modes?.map((item) => item.name) ?? []),
        playerPerspectives: JSON.stringify(game.player_perspectives?.map((item) => item.name) ?? []),
        gameEngines: JSON.stringify(game.game_engines?.map((item) => item.name) ?? []),
        ageRating: JSON.stringify(game.age_ratings ?? (rawg?.esrb_rating ? [rawg.esrb_rating.name] : [])),
        franchises: JSON.stringify(game.franchises?.map((item) => item.name) ?? []),
        collections: JSON.stringify(game.collections?.map((item) => item.name) ?? []),
        websites: JSON.stringify(game.websites ?? []), playtime: rawg?.playtime ?? null,
      },
      update: {
        rawgId: rawg?.id ?? undefined, slug: game.slug ?? undefined,
        summary: cleanText(game.summary) ?? cleanText(game.storyline) ?? undefined,
        description: cleanText(game.storyline) ?? undefined, releaseDate: releaseDate ?? undefined,
        coverUrl: imageUrl(game.cover?.image_id, "t_cover_big") ?? rawg?.background_image ?? undefined,
        backgroundImage: imageUrl(game.artworks?.[0]?.image_id) ?? imageUrl(game.screenshots?.[0]?.image_id) ?? rawg?.background_image ?? undefined,
        rating: rawg?.rating ?? undefined, metacritic: rawg?.metacritic ?? undefined,
        genres: JSON.stringify(genres), platforms: JSON.stringify(platforms),
        developers: JSON.stringify(developers.length ? developers : rawg?.developers?.map((item) => item.name) ?? []),
        publishers: JSON.stringify(publishers.length ? publishers : rawg?.publishers?.map((item) => item.name) ?? []),
        igdbRating: game.rating ?? null, igdbRatingCount: game.rating_count ?? null,
        igdbAggregatedRating: game.aggregated_rating ?? null, igdbAggregatedRatingCount: game.aggregated_rating_count ?? null,
        rawgRating: rawg?.rating ?? null, rawgRatingCount: rawg?.ratings_count ?? null, metacriticUrl: rawg?.metacritic_url ?? null,
        screenshots: JSON.stringify((game.screenshots ?? []).map((item) => imageUrl(item.image_id)).filter(Boolean)),
        artworks: JSON.stringify((game.artworks ?? []).map((item) => imageUrl(item.image_id)).filter(Boolean)),
        videos: JSON.stringify(game.videos ?? []), themes: JSON.stringify(game.themes?.map((item) => item.name) ?? []),
        gameModes: JSON.stringify(game.game_modes?.map((item) => item.name) ?? []),
        playerPerspectives: JSON.stringify(game.player_perspectives?.map((item) => item.name) ?? []),
        gameEngines: JSON.stringify(game.game_engines?.map((item) => item.name) ?? []),
        ageRating: JSON.stringify(game.age_ratings ?? (rawg?.esrb_rating ? [rawg.esrb_rating.name] : [])),
        franchises: JSON.stringify(game.franchises?.map((item) => item.name) ?? []),
        collections: JSON.stringify(game.collections?.map((item) => item.name) ?? []),
        websites: JSON.stringify(game.websites ?? []), playtime: rawg?.playtime ?? undefined,
      },
    });
    return {
      id: saved.id, igdbId: saved.igdbId, name: saved.name, summary: saved.summary,
      releaseDate: saved.releaseDate?.toISOString() ?? null, coverUrl: saved.coverUrl,
      rating: saved.rating, metacritic: saved.metacritic, igdbRating: saved.igdbRating,
      rawgRating: saved.rawgRating, genres: JSON.parse(saved.genres || "[]"),
    };
  };
  // Small batches so 40 results don't exhaust the database connection pool.
  const results: Awaited<ReturnType<typeof saveOne>>[] = [];
  for (let i = 0; i < igdbGames.length; i += 5) results.push(...await Promise.all(igdbGames.slice(i, i + 5).map(saveOne)));
  return results;
}

export async function getRawgDetails(rawgId: number) {
  const url = new URL(`https://api.rawg.io/api/games/${rawgId}`);
  url.searchParams.set("key", requiredEnv("RAWG_API_KEY"));
  const response = await fetch(url, { next: { revalidate: 3600 } });
  if (!response.ok) throw new Error(`RAWG details request failed (${response.status}).`);
  return response.json() as Promise<{
    description?: string; background_image_additional?: string; website?: string; metacritic_url?: string;
    metacritic_platforms?: { metascore: number; url: string; platform?: { name?: string } }[];
    esrb_rating?: { name?: string }; playtime?: number;
  }>;
}


type RecommendationRawg = {
  id:number; name:string; released?:string; background_image?:string;
  metacritic?:number; metacritic_url?:string; genres?:{name:string}[];
};

function shuffle<T>(items:T[]):T[] {
  const result=[...items];
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}

export async function getRecommendedGames(){
  // IGDB follows is used only as a popularity signal; no IGDB/RAWG user rating is read.
  const fields="name,slug,summary,first_release_date,cover.image_id,artworks.image_id,genres.name,themes.name,follows";
  const startPage=1+Math.floor(Math.random()*4);
  const [igdbGames,rawgPages]=await Promise.all([
    igdbRequest<IgdbGame[]>("games","fields "+fields+"; where follows > 10; sort follows desc; limit 150;"),
    Promise.all([startPage,startPage+1,startPage+2].map(async page=>{
      const url=new URL("https://api.rawg.io/api/games");
      url.searchParams.set("key",requiredEnv("RAWG_API_KEY"));
      url.searchParams.set("ordering","-metacritic");
      url.searchParams.set("page_size","40");
      url.searchParams.set("page",String(page));
      const response=await fetch(url,{cache:"no-store"});
      if(!response.ok)throw new Error("RAWG Metacritic data unavailable.");
      return (await response.json() as {results?:RecommendationRawg[]}).results??[];
    }))
  ]);
  const rawgGames=rawgPages.flat();
  const usedRawgIds=new Set<number>();
  const saved=await Promise.all(igdbGames.map(async game=>{
    const rawg=rawgGames.find(item=>!usedRawgIds.has(item.id)&&normalizeName(item.name)===normalizeName(game.name)&&typeof item.metacritic==="number");
    if(!rawg)return null;
    usedRawgIds.add(rawg.id);
    const existing=await db.game.findUnique({where:{rawgId:rawg.id},select:{id:true,igdbId:true}});
    if(existing&&existing.igdbId!==game.id)return null;
    if(existing&&!existing.igdbId)await db.game.update({where:{id:existing.id},data:{igdbId:game.id}});
    const releaseDate=game.first_release_date?new Date(game.first_release_date*1000):rawg.released?new Date(rawg.released):null;
    const genres=game.genres?.map(x=>x.name)??rawg.genres?.map(x=>x.name)??[];
    const coverUrl=imageUrl(game.cover?.image_id,"t_cover_big")??rawg.background_image??null;
    const row=await db.game.upsert({
      where:{igdbId:game.id},
      create:{name:game.name,igdbId:game.id,slug:game.slug??null,summary:cleanText(game.summary),releaseDate,coverUrl,backgroundImage:imageUrl(game.artworks?.[0]?.image_id)??rawg.background_image??null,metacritic:rawg.metacritic??null,metacriticUrl:rawg.metacritic_url??null,genres:JSON.stringify(genres),themes:JSON.stringify(game.themes?.map(x=>x.name)??[]),rawgId:rawg.id},
      update:{slug:game.slug??undefined,summary:cleanText(game.summary)??undefined,releaseDate:releaseDate??undefined,coverUrl:coverUrl??undefined,backgroundImage:imageUrl(game.artworks?.[0]?.image_id)??rawg.background_image??undefined,metacritic:rawg.metacritic??undefined,metacriticUrl:rawg.metacritic_url??undefined,genres:JSON.stringify(genres),themes:JSON.stringify(game.themes?.map(x=>x.name)??[])}
    });
    return {id:row.id,name:row.name,summary:row.summary,releaseDate:row.releaseDate?.toISOString()??null,coverUrl:row.coverUrl,genres,themes:game.themes?.map(x=>x.name)??[],metacritic:row.metacritic};
  }));
  const eligible=saved.flatMap((game)=>game&&game.metacritic!==null?[game]:[]);
  const qualityPool=eligible.filter(game=>(game.metacritic??0)>=65);
  const pool=(qualityPool.length>=18?qualityPool:eligible).sort((a,b)=>(b.metacritic??0)-(a.metacritic??0)).slice(0,60);
  return shuffle(shuffle(pool).slice(0,18));
}
