"use client";

import { type CSSProperties, type FormEvent, type ReactNode, useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Game = { id:number; name:string; summary:string|null; releaseDate:string|null; coverUrl:string|null; genres:string[]; themes?:string[]; metacritic:number|null };

const nav = [
  { href:"/", label:"الرئيسية" },
  { href:"/#discover", label:"استكشف" },
  { href:"/profile", label:"مكتبتي" },
  { href:"/friends", label:"المجتمع" },
];

const moods = [
  { label:"رعب وأجواء ثقيلة", prompt:"أريد لعبة رعب نفسي بأجواء ثقيلة وغموض وألغاز" },
  { label:"قصة وشخصيات", prompt:"أريد لعبة بقصة قوية وشخصيات عميقة وحوارات ممتازة" },
  { label:"قتال سريع", prompt:"أريد أكشن سريع وقتال ممتع وتحدي عالي" },
  { label:"عالم غريب", prompt:"أريد عالماً سريالياً وغريباً مليئاً بالأسرار والاستكشاف" },
  { label:"تجربة قصيرة", prompt:"أريد لعبة قصيرة ومركزة تنتهي خلال 5 إلى 10 ساعات" },
];

function Brand(){return <Link href="/" className="ks-brand" aria-label="كشكول"><span className="ks-mark"><svg viewBox="0 0 44 44" fill="none"><path d="M9 8.5h18.5a7.5 7.5 0 0 1 7.5 7.5v20H16.5A7.5 7.5 0 0 1 9 28.5v-20Z" stroke="currentColor" strokeWidth="2.4"/><path d="M15 14h13M15 20h13M15 26h8M34.5 10.5l-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/></svg></span><span className="ks-brand-name">كشكول<span>.</span></span></Link>}

function GameCard({game,index=0}:{game:Game;index?:number}) {
  const year=game.releaseDate?new Date(game.releaseDate).getUTCFullYear():null;
  return <Link href={"/games/"+game.id} className="ks-game-card" style={{"--card-index":index} as CSSProperties}>
    <div className="ks-poster">
      {game.coverUrl?<img src={game.coverUrl} alt={game.name} loading="lazy"/>:<div className="ks-no-poster">KASHKOOL</div>}
      <span className="ks-card-index">{String(index+1).padStart(2,"0")}</span>
      {game.metacritic!=null&&<span className="ks-score">{game.metacritic}<small>MC</small></span>}
      <span className="ks-card-open">التفاصيل ↗</span>
    </div>
    <div className="ks-game-info"><strong>{game.name}</strong><span>{[year,game.genres?.slice(0,2).join(" · ")].filter(Boolean).join(" / ")||"اكتشف اللعبة"}</span></div>
  </Link>;
}

function SectionHeading({eyebrow,title,description,action}:{eyebrow:string;title:string;description?:string;action?:ReactNode}) {
  return <div className="ks-section-head"><div><span className="ks-overline">{eyebrow}</span><h2>{title}</h2>{description&&<p>{description}</p>}</div>{action}</div>;
}

export default function Home(){
 const [query,setQuery]=useState("");
 const [games,setGames]=useState<Game[]>([]);
 const [recommended,setRecommended]=useState<Game[]>([]);
 const [message,setMessage]=useState("");
 const [recommendLoading,setRecommendLoading]=useState(false);
 const [searching,setSearching]=useState(false);
 const [prompt,setPrompt]=useState("");
 const [aiGames,setAiGames]=useState<Game[]>([]);
 const [aiMessage,setAiMessage]=useState("");
 const [aiLoading,setAiLoading]=useState(false);

 const loadRecommendations=useCallback(async(force=false)=>{
   setRecommendLoading(true);
   try{
     const endpoint=force?"/api/recommendations?refresh="+Date.now():"/api/recommendations";
     const r=await fetch(endpoint,{cache:"no-store"});
     const d=await r.json();
     if(!r.ok)throw new Error(d.error||"تعذر تحميل المقترحات");
     setRecommended(d.games||[]);
   }catch{setMessage("تعذر تحميل المقترحات حالياً. جرّب مرة ثانية.");}
   finally{setRecommendLoading(false);}
 },[]);
 useEffect(()=>{void loadRecommendations(false);},[loadRecommendations]);

 async function search(e:FormEvent<HTMLFormElement>){
   e.preventDefault();
   if(query.trim().length<2){setMessage("اكتب حرفين على الأقل للبحث.");return;}
   setSearching(true);setMessage("");setGames([]);
   try{
     const r=await fetch("/api/search?q="+encodeURIComponent(query.trim()));
     const d=await r.json();
     if(!r.ok)throw new Error(d.error||"تعذر البحث");
     setGames(d.games||[]);
     if(!d.games?.length)setMessage("ما لقينا نتائج. جرّب اسم مختلف.");
   }catch(err){setMessage(err instanceof Error?err.message:"حدث خطأ أثناء البحث.");}
   finally{setSearching(false);}
 }

 async function discover(e:FormEvent<HTMLFormElement>){
   e.preventDefault();
   if(prompt.trim().length<3){setAiMessage("اوصف لنا الأجواء أو النوع اللي تحبه.");return;}
   setAiLoading(true);setAiMessage("");setAiGames([]);
   try{
     const r=await fetch("/api/recommend",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt})});
     const d=await r.json();
     if(!r.ok)throw new Error(d.error||"تعذر توليد المقترحات");
     setAiGames(d.games||[]);
     if(!d.games?.length)setAiMessage("ما حصلنا تطابق قوي. جرّب وصفاً أبسط.");
   }catch(err){setAiMessage(err instanceof Error?err.message:"حدث خطأ.");}
   finally{setAiLoading(false);}
 }

 return <div className="ks-shell">
  <header className="ks-header"><div className="ks-header-inner">
    <Brand/>
    <nav className="ks-nav" aria-label="التنقل الرئيسي">{nav.map((item)=><Link key={item.href} href={item.href} className={item.href==="/"?"active":""}>{item.label}</Link>)}</nav>
    <div className="ks-actions"><Link href="/updates">آخر التحديثات</Link><Link href="/auth" className="ks-login">حسابك ↗</Link></div>
  </div></header>

  <main className="ks-main">
    <section className="ks-welcome">
      <div className="ks-welcome-copy">
        <span className="ks-eyebrow"><i/> مساحة اللاعب، على مزاجك</span>
        <h1>مو كل لعبة<br/>تستاهل وقتك.<br/><em>اكتشف اللي تشبهك.</em></h1>
        <p>مكان واحد تجمع بيه ألعابك، تحفظ تجاربك، تكتشف ألعاب جديدة، وتعرف شنو يستاهل وقتك فعلاً.</p>
        <form className="ks-search" onSubmit={search}>
          <span aria-hidden="true">⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث عن لعبة أو سلسلة..." aria-label="البحث عن لعبة"/>
          <button disabled={searching}>{searching?"نبحث...":"ابحث ↗"}</button>
        </form>
        {message&&<p className="ks-inline-message" role="status">{message}</p>}
        <div className="ks-hero-meta"><span><i/> اكتشف</span><span>رتّب مكتبتك</span><span>شارك ذوقك</span></div>
      </div>
      <div className="ks-welcome-art" aria-label="هوية كشكول البصرية">
        <div className="ks-art-glow"/><div className="ks-art-orbit ks-orbit-one"/><div className="ks-art-orbit ks-orbit-two"/>
        <div className="ks-art-note"><span>YOUR NEXT<br/>ADVENTURE</span><b>PLAY<br/>WHAT<br/>MOVES YOU.</b><small>DISCOVER · COLLECT · REMEMBER</small></div>
        <div className="ks-art-symbol">ك</div><div className="ks-art-sticker">دفتر<br/>تجاربك</div>
      </div>
    </section>

    <section className="ks-quick-links" aria-label="اختصارات كشكول">
      <Link href="/profile"><span className="ks-quick-icon">▤</span><span><b>مكتبتك</b><small>كل ألعابك بمكان واحد</small></span><i>↗</i></Link>
      <Link href="/friends"><span className="ks-quick-icon">◎</span><span><b>مجتمع اللاعبين</b><small>أصدقاء وتقييمات وقوائم</small></span><i>↗</i></Link>
      <Link href="/#discover"><span className="ks-quick-icon">⌕</span><span><b>اكتشف لعبة</b><small>ابحث حسب ذوقك</small></span><i>↗</i></Link>
    </section>

    {games.length>0&&<section className="ks-section ks-results"><SectionHeading eyebrow="SEARCH / RESULTS" title="نتائج البحث" action={<button type="button" onClick={()=>{setGames([]);setQuery("");}}>إغلاق ×</button>}/><div className="ks-game-grid">{games.map((g,i)=><GameCard key={g.id} game={g} index={i}/>)}</div></section>}

    <section className="ks-section ks-picks">
      <SectionHeading eyebrow="HANDPICKED DISCOVERY / 01" title="ألعاب تستحق وقتك" description="قائمة تتجدد باستمرار. تقييم الجودة المعروض هنا من Metacritic فقط." action={<button type="button" onClick={()=>loadRecommendations(true)} disabled={recommendLoading}>{recommendLoading?"نحدّث...":"اكتشف غيرها ↻"}</button>}/>
      {recommended.length?<div className="ks-game-rail">{recommended.map((g,i)=><GameCard key={g.id} game={g} index={i}/>)}</div>:<div className="ks-loading-state"><span className="ks-loader"/>جاري تجهيز اختيارات كشكول...</div>}
    </section>

    <section id="discover" className="ks-discover">
      <div className="ks-discover-intro"><span className="ks-overline">KASHKOOL DISCOVERY / 02</span><h2>مزاجك يحدد<br/><em>اللعبة الجاية.</em></h2><p>مو لازم تعرف اسم اللعبة. احچيلنا عن التجربة اللي تريدها: أجواء، قصة، قتال، مدة لعب أو حتى إحساس معين. نخلي بحثك نقطة بداية للاكتشاف.</p>
        <div className="ks-prompt-chips">{moods.map(m=><button key={m.label} type="button" onClick={()=>setPrompt(m.prompt)}>{m.label}</button>)}</div>
      </div>
      <form className="ks-discover-form" onSubmit={discover}><div className="ks-form-heading"><span>✳</span><div><label htmlFor="ks-prompt">شنو التجربة اللي تدور عليها؟</label><small>اكتب بطريقتك، مو لازم تستخدم مصطلحات محددة.</small></div></div>
        <textarea id="ks-prompt" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="مثلاً: لعبة أكشن بمنظور ثالث، عالم سريالي، قتال ممتع وقصة غامضة..." rows={5}/>
        <button disabled={aiLoading}>{aiLoading?"نفتّش بدفترك...":"رشّحلي ألعاب تناسبني ↗"}</button>
        {aiMessage&&<p role="status">{aiMessage}</p>}
      </form>
    </section>

    {aiGames.length>0&&<section className="ks-section"><SectionHeading eyebrow="YOUR MATCHES / 03" title="اختيارات قريبة من وصفك" description="هذه النتائج الأقرب للوصف الذي كتبته."/><div className="ks-game-grid">{aiGames.map((g,i)=><GameCard key={g.id} game={g} index={i}/>)}</div></section>}

    <section className="ks-editorial">
      <div className="ks-editorial-heading"><span className="ks-overline">MAKE IT YOURS / 04</span><h2>مو بس تكتشف ألعاب.<br/><em>تبني دفتر تجاربك.</em></h2><p>كل لعبة تلعبها تترك ذكرى. كشكول يساعدك ترتّبها، تقيّمها، وترجع إلها بأي وقت.</p></div>
      <div className="ks-editorial-cards">
        <Link href="/profile" className="ks-editorial-card ks-library-card"><span>01 / YOUR COLLECTION</span><b>مكتبة واحدة.<br/>تنظيم على كيفك.</b><small>ألعبها، أنهيتها، أريد ألعبها، أو قوائمك الخاصة.</small><i>افتح المكتبة ↗</i></Link>
        <Link href="/friends" className="ks-editorial-card ks-social-card"><span>02 / PLAYER COMMUNITY</span><b>ذوقك أحلى<br/>لما تشاركه.</b><small>تابع أصدقاءك وشوف ألعابهم وتقييماتهم.</small><i>اكتشف المجتمع ↗</i></Link>
        <Link href="/updates" className="ks-editorial-card ks-journal-card"><span>03 / THE JOURNAL</span><b>كل جديد<br/>بدفترك.</b><small>تابع تحسينات كشكول والإضافات الجديدة.</small><i>آخر التحديثات ↗</i></Link>
      </div>
    </section>

    <footer className="ks-footer"><Brand/><span>كل لعبة تستحق أن تُتذكّر.</span><div><Link href="/updates">التحديثات</Link><Link href="/auth">الحساب</Link></div><small>KASHKOOL © 2026</small></footer>
  </main>
 </div>;
}
