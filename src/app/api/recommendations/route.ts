import { NextResponse } from "next/server";
import { getRecommendedGames } from "@/lib/games/providers";
export async function GET(){
 try{
  const games=await getRecommendedGames();
  return NextResponse.json({games},{headers:{"Cache-Control":"public, s-maxage=900, stale-while-revalidate=1800"}});
 }catch(error){
  console.error("Recommendations failed:",error);
  return NextResponse.json({error:"تعذر تحميل الألعاب المقترحة. تأكد من إعدادات IGDB وRAWG."},{status:502});
 }
}
