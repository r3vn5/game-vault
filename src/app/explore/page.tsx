"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useLang } from "@/lib/i18n";

type Game={id:number;name:string;summary:string|null;releaseDate:string|null;coverUrl:string|null;genres:string[];metacritic:number|null};

const categories=[
 {label:"رعب",en:"Horror",term:"Resident Evil"},
 {label:"قصص عميقة",en:"Deep stories",term:"Disco Elysium"},
 {label:"أكشن",en:"Action",term:"Devil May Cry"},
 {label:"سولزلايك",en:"Soulslike",term:"Soulslike"},
 {label:"عالم مفتوح",en:"Open world",term:"Open World"},
 {label:"ميترويدفينيا",en:"Metroidvania",term:"Metroidvania"},
 {label:"ألغاز",en:"Puzzle",term:"Puzzle"},
 {label:"خيال علمي",en:"Sci-fi",term:"Science Fiction"},
];

function GameTile({game}:{game:Game}){
 const year=game.releaseDate?new Date(game.releaseDate).getUTCFullYear():null;
 return <Link href={"/games/"+game.id} className="group overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] transition-all hover:-translate-y-1 hover:border-[var(--color-accent)]/60">
  <div className="relative aspect-[3/4] overflow-hidden bg-[var(--color-bg-primary)]">{game.coverUrl?<img src={game.coverUrl} alt={game.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"/>:<div className="grid h-full place-items-center text-xs text-[var(--color-text-secondary)]">KASHKOOL</div>}
  {<span className="absolute left-2 top-2 rounded-md bg-black/85 px-2 py-1 text-xs font-bold text-[#c4f36b]">{game.metacritic??"—"}<small className="mr-1 text-[9px]">MC</small></span>}</div>
  <div className="p-3"><h3 className="line-clamp-2 text-sm font-bold text-white group-hover:text-[var(--color-accent)]">{game.name}</h3><p className="mt-1 text-[10px] text-[var(--color-text-secondary)]">{[year,...(game.genres||[]).slice(0,2)].filter(Boolean).join(" · ")}</p></div>
 </Link>;
}

export default function ExplorePage(){
 const {tr}=useLang();
 const [page,setPage]=useState(1);
 const [hasMore,setHasMore]=useState(false);
 const [term,setTerm]=useState("");
 const [query,setQuery]=useState("");
 const [games,setGames]=useState<Game[]>([]);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const [searched,setSearched]=useState(false);
 async function runSearch(term:string){
  const value=term.trim();if(value.length<2){setError("اكتب حرفين على الأقل.");return;}
  setQuery(value);setLoading(true);setError("");setSearched(true);setGames([]);setTerm(value);setPage(1);setHasMore(false);
  try{const response=await fetch("/api/search?q="+encodeURIComponent(value));const data=await response.json();if(!response.ok)throw new Error(data.error||"تعذر البحث");setGames(data.games||[]);setHasMore(!!data.hasMore);if(!data.games?.length)setError("ما حصلنا نتائج. جرّب كلمة ثانية.");}
  catch(e){setError(e instanceof Error?e.message:"حدث خطأ أثناء البحث.");}
  finally{setLoading(false);}
 }
 async function more(){
  setLoading(true);setError("");
  try{const response=await fetch("/api/search?q="+encodeURIComponent(term)+"&page="+(page+1));const data=await response.json();if(!response.ok)throw new Error(data.error||tr("تعذر البحث","Search failed"));setGames(current=>[...current,...(data.games as Game[]).filter(g=>!current.some(c=>c.id===g.id))]);setPage(page+1);setHasMore(!!data.hasMore);}
  catch(e){setError(e instanceof Error?e.message:tr("حدث خطأ","Something went wrong"));}
  finally{setLoading(false);}
 }
 function submit(e:FormEvent){e.preventDefault();void runSearch(query);}
 return <main className="gv-page min-h-screen bg-[var(--color-bg-primary)] px-4 pb-24 pt-8 text-white sm:px-6">
  <div className="mx-auto max-w-6xl">
   <div className="mb-8 flex items-center justify-between"><Link href="/" className="text-sm text-[var(--color-text-secondary)] hover:text-white">{tr("← الرئيسية","← Home")}</Link><span className="text-[10px] tracking-[.2em] text-[var(--color-accent)]">KASHKOOL / DISCOVER</span></div>
   <header className="relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[radial-gradient(ellipse_at_15%_20%,#c4f36b1c,transparent_50%),#111713] p-7 sm:p-12">
    <span className="text-[10px] tracking-[.22em] text-[var(--color-accent)]">YOUR NEXT GREAT GAME</span>
    <h1 className="mt-5 text-4xl font-black leading-tight sm:text-6xl">{tr("شنو نلعب","What should we play")} <span className="text-[var(--color-accent)]">{tr("اليوم؟","today?")}</span></h1>
    <p className="mt-4 max-w-xl text-sm leading-8 text-[var(--color-text-secondary)]">{tr("اكتب اسم لعبة، سلسلة، نوع أو فكرة. كشكول يبحث في قاعدة الألعاب ويجمع لك النتائج بمكان واحد.","Type a game, series, genre or idea.")}</p>
    <form onSubmit={submit} className="mt-7 flex flex-col gap-2 rounded-xl border border-[var(--color-border)] bg-black/25 p-2 sm:flex-row"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={tr("اسم لعبة، نوع، سلسلة...","Game, genre, series...")} className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-white outline-none placeholder:text-[var(--color-text-secondary)]"/><button disabled={loading} className="rounded-lg bg-[var(--color-accent)] px-6 py-3 text-sm font-black text-black disabled:opacity-50">{loading?tr("نبحث...","Searching..."):tr("ابحث عن ألعاب ↗","Search games ↗")}</button></form>
    {error&&<p role="status" className="mt-3 text-sm text-[var(--color-accent)]">{error}</p>}
   </header>
   {!searched&&<section className="mt-12"><div className="mb-5"><span className="text-[10px] tracking-[.2em] text-[var(--color-accent)]">BROWSE BY MOOD</span><h2 className="mt-2 text-2xl font-black">{tr("ابدأ من النوع اللي تحبه","Start with a genre you love")}</h2><p className="mt-2 text-xs text-[var(--color-text-secondary)]">{tr("اختصارات بحث جاهزة تساعدك تبدأ.","Quick searches to get you going.")}</p></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{categories.map((item,i)=><button key={item.label} onClick={()=>void runSearch(item.term)} className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-5 text-right transition-all hover:-translate-y-1 hover:border-[var(--color-accent)]/60"><span className="text-[10px] text-[var(--color-text-secondary)]">0{i+1} / CATEGORY</span><span className="mt-4 block text-lg font-bold group-hover:text-[var(--color-accent)]">{tr(item.label,item.en)}</span><span className="mt-2 block text-[10px] text-[var(--color-text-secondary)]">{tr("اكتشف الألعاب ↗","Discover ↗")}</span></button>)}</div></section>}
   {searched&&<section className="mt-10"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><span className="text-[10px] tracking-[.2em] text-[var(--color-accent)]">SEARCH RESULTS</span><h2 className="mt-2 text-2xl font-black">{tr("نتائج","Results")}: {query}</h2><p className="mt-1 text-xs text-[var(--color-text-secondary)]">{games.length} {tr("نتيجة","results")}</p></div><button onClick={()=>{setSearched(false);setGames([]);setError("");}} className="text-xs text-[var(--color-accent)]">{tr("رجوع للتصنيفات ↗","Back to genres ↗")}</button></div>{loading&&!games.length?<div className="py-20 text-center text-sm text-[var(--color-text-secondary)]">نبحث في مكتبة الألعاب...</div>:games.length>0?<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">{games.map(game=><GameTile key={game.id} game={game}/>)}</div>:<div className="rounded-xl border border-dashed border-[var(--color-border)] py-16 text-center text-sm text-[var(--color-text-secondary)]">ماكو نتائج حالياً. جرّب عبارة مختلفة.</div>}{hasMore&&<div className="mt-8 text-center"><button disabled={loading} onClick={()=>void more()} className="rounded-lg bg-[var(--color-accent)] px-8 py-3 text-sm font-black text-black disabled:opacity-50">{loading?tr("لحظة...","Loading..."):tr("عرض المزيد","Load more")}</button></div>}</section>}
   <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border)] pt-6 text-xs text-[var(--color-text-secondary)]"><span>{tr("اكتشف، جرّب، وخلي تجربتك تنحفظ.","Discover, play, and keep your journey.")}</span><Link href="/profile" className="text-[var(--color-accent)]">{tr("رتّب مكتبتك ↗","Organise your library ↗")}</Link></footer>
  </div>
 </main>;
}
