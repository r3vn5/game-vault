import { NextRequest, NextResponse } from "next/server";
import { getRecommendedGames, searchAndSaveGames } from "@/lib/games/providers";

const signals:Record<string,{words:string[];search:string[]}> = {
 action:{words:["action","hack and slash","shooter","fighting","قتال","أكشن","حركة","مواجهات"],search:["action adventure","hack and slash"]},
 surreal:{words:["surreal","psychological","mystery","weird","سريالي","غرائبي","نفسي","غموض","غريب"],search:["psychological horror","surreal adventure"]},
 horror:{words:["horror","survival horror","رعب","خوف","مرعبة","مرعب"],search:["survival horror","horror"]},
 story:{words:["role-playing","adventure","narrative","story rich","قصة","شخصيات","سرد","حوارات","دراما"],search:["story rich","narrative adventure"]},
 open:{words:["open world","sandbox","عالم مفتوح","استكشاف","عالم واسع"],search:["open world"]},
 puzzle:{words:["puzzle","logic","ألغاز","الغاز","ذكاء","حل الألغاز"],search:["puzzle adventure"]},
 souls:{words:["souls-like","soulslike","challenging","صعب","سولز","تحدي","قتال صعب"],search:["soulslike"]},
 sci:{words:["science fiction","sci-fi","cyberpunk","خيال علمي","سايبربنك","فضاء"],search:["science fiction"]},
 fantasy:{words:["fantasy","dark fantasy","خيال","فانتازيا","سحر"],search:["dark fantasy"]},
 platform:{words:["platformer","metroidvania","منصات","ميترويدفانيا","قفز"],search:["metroidvania"]},
 short:{words:["short","brief","قصيرة","قصير","5 ساعات","عشر ساعات","10 ساعات"],search:["short games"]},
};

function norm(value:string){return value.toLowerCase().replace(/[ً-ٟ]/g,"").replace(/[^a-z0-9ء-ي ]/g," ").replace(/\s+/g," ").trim();}
function parseList(value:unknown):string[]{return Array.isArray(value)?value.filter((x):x is string=>typeof x==="string"):[];}

export async function POST(request:NextRequest){
 try{
  const body=await request.json() as {prompt?:string};
  const prompt=String(body.prompt??"").trim().slice(0,300);
  if(prompt.length<3)return NextResponse.json({error:"اكتب وصفاً أطول شوي."},{status:400});
  const text=norm(prompt);
  const keys=Object.entries(signals).filter(([,group])=>group.words.some(word=>text.includes(norm(word)))).map(([key])=>key);
  const targetedTerms=[...new Set(keys.flatMap(key=>signals[key].search))].slice(0,3);

  const [base, targeted] = await Promise.all([
    getRecommendedGames(),
    Promise.all(targetedTerms.map(async term=>{try{return await searchAndSaveGames(term);}catch(error){console.warn("Targeted recommendation search skipped:",term,error);return [];}})),
  ]);
  const seen=new Set<number>();
  const candidates=[...targeted.flat(),...base].filter(game=>{if(seen.has(game.id))return false;seen.add(game.id);return game.metacritic!==null;});
  const ranked=candidates.map(game=>{
   const genres=parseList(game.genres),themes=parseList((game as {themes?:unknown}).themes);
   const haystack=norm([game.name,game.summary??"",...genres,...themes].join(" "));
   const hits=keys.filter(key=>signals[key].words.some(word=>haystack.includes(norm(word)))||signals[key].search.some(word=>haystack.includes(norm(word)))).length;
   const quality=(game.metacritic??0)*0.025;
   return {game,score:hits*4+quality};
  }).sort((a,b)=>b.score-a.score);
  const matched=ranked.filter(item=>item.score>0).slice(0,12).map(item=>item.game);
  const fallback=ranked.filter(item=>item.game.metacritic!==null).slice(0,8).map(item=>item.game);
  return NextResponse.json({games:matched.length?matched:fallback,matched:keys});
 }catch(error){
  console.error("Smart recommendations failed:",error);
  return NextResponse.json({error:"تعذر إنشاء الترشيحات حالياً."},{status:502});
 }
}
