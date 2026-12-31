import { NextRequest, NextResponse } from "next/server";
import { getRecommendedGames } from "@/lib/games/providers";
const signals:Record<string,string[]> = {
 action:["action","hack and slash","shooter","fighting","قتال","أكشن","حركة"],
 surreal:["surreal","psychological","mystery","weird","سريالي","غرائبي","نفسي","غموض"],
 horror:["horror","survival horror","رعب","خوف"],
 story:["role-playing","adventure","narrative","story rich","قصة","شخصيات","سرد"],
 open:["open world","sandbox","عالم مفتوح","استكشاف"],
 puzzle:["puzzle","logic","ألغاز","ذكاء"],
 souls:["souls-like","soulslike","challenging","صعب","سولز"],
 sci:["science fiction","sci-fi","cyberpunk","خيال علمي","سايبربنك"],
 fantasy:["fantasy","dark fantasy","خيال","فانتازيا"],
 platform:["platformer","metroidvania","منصات","ميترويدفانيا"]
};
function norm(value:string){return value.toLowerCase().replace(/[ً-ٟ]/g,"").replace(/[^a-z0-9ء-ي ]/g," ");}
export async function POST(request:NextRequest){
 try{
  const body=await request.json() as {prompt?:string};
  const prompt=String(body.prompt??"").trim().slice(0,300);
  if(prompt.length<3)return NextResponse.json({error:"اكتب وصفاً أطول شوي."},{status:400});
  const text=norm(prompt);
  const keys=Object.entries(signals).filter(([,words])=>words.some(word=>text.includes(norm(word)))).map(([key])=>key);
  const games=await getRecommendedGames();
  const ranked=games.map(game=>{
   const haystack=norm([game.name,game.summary??"",...(game.genres??[]),...(game.themes??[])].join(" "));
   const hits=keys.filter(key=>signals[key].some(word=>haystack.includes(norm(word)))).length;
   const quality=(game.metacritic??0)*0.035;
   return {game,score:hits*3+quality};
  }).sort((a,b)=>b.score-a.score);
  const matches=ranked.filter(item=>item.score>0&&item.game.metacritic!=null).slice(0,12).map(item=>item.game);
  return NextResponse.json({games:matches.length?matches:ranked.filter(item=>item.game.metacritic!=null).slice(0,8).map(item=>item.game),matched:keys});
 }catch(error){
  console.error("Smart recommendations failed:",error);
  return NextResponse.json({error:"تعذر إنشاء الترشيحات حالياً."},{status:502});
 }
}
