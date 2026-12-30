"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Person = { id: string; name: string | null; image: string | null };
type RequestItem = { id: string; sender?: Person; receiver?: Person };
type SearchPerson = Person & { relation: { id: string; status: string; outgoing: boolean } | null };

export default function FriendsPage() {
  const [incoming,setIncoming]=useState<RequestItem[]>([]);
  const [outgoing,setOutgoing]=useState<RequestItem[]>([]);
  const [friends,setFriends]=useState<{requestId:string;user:Person}[]>([]);
  const [results,setResults]=useState<SearchPerson[]>([]);
  const [query,setQuery]=useState("");
  const [message,setMessage]=useState("");
  const [loading,setLoading]=useState(true);

  const load=useCallback(async()=>{
    const response=await fetch("/api/friends");
    const data=await response.json();
    if(!response.ok){setMessage(data.error||"تعذر تحميل الأصدقاء");setLoading(false);return;}
    setIncoming(data.incoming);setOutgoing(data.outgoing);setFriends(data.friends);setLoading(false);
  },[]);
  useEffect(()=>{void load();},[load]);

  async function search(value:string){
    setQuery(value);
    if(value.trim().length<2){setResults([]);return;}
    const response=await fetch("/api/friends?q="+encodeURIComponent(value));
    const data=await response.json();
    setResults(data.users||[]);
  }
  async function act(url:string,method:string,body?:unknown){
    setMessage("");
    const response=await fetch(url,{method,headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
    const data=await response.json();
    if(!response.ok){setMessage(data.error||"تعذر تنفيذ العملية");return;}
    setMessage("تم تحديث قائمة الأصدقاء");await load();if(query.trim().length>=2)await search(query);
  }
  const person=(p:Person)=> <Link href={"/users/"+p.id} className="flex items-center gap-3 min-w-0 hover:opacity-80"><img src={p.image||"https://api.dicebear.com/7.x/initials/svg?seed=Player"} className="w-11 h-11 rounded-full object-cover" alt="" /><div className="min-w-0"><p className="text-white font-semibold truncate">{p.name||"Player"}</p><p className="text-xs text-[var(--color-text-secondary)]">عرض الملف الشخصي</p></div></Link>;

  return <main className="gv-page min-h-screen bg-[var(--color-bg-primary)] px-4 py-10"><div className="max-w-3xl mx-auto">
    <div className="flex justify-between items-center mb-8"><div><Link href="/" className="text-sm text-[var(--color-text-secondary)]">← الرئيسية</Link><h1 className="text-3xl font-bold text-white mt-3">الأصدقاء</h1></div><div className="flex gap-4"><Link href="/messages" className="text-sm text-[var(--color-accent)]">الرسائل</Link><Link href="/profile" className="text-sm text-[var(--color-accent)]">ملفي الشخصي</Link></div></div>
    {message&&<p className="mb-5 rounded-lg bg-[var(--color-bg-secondary)] p-3 text-sm text-white">{message}</p>}
    <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-5 mb-6"><h2 className="text-lg font-bold text-white mb-3">ابحث عن لاعبين</h2><input value={query} onChange={e=>void search(e.target.value)} placeholder="الاسم أو البريد الإلكتروني..." className="w-full rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-4 py-3 text-white outline-none" />
      <div className="mt-4 space-y-3">{results.map(p=><div key={p.id} className="flex justify-between items-center gap-3">{person(p)}{!p.relation?<button onClick={()=>void act("/api/friends","POST",{receiverId:p.id})} className="text-sm rounded-lg bg-white text-black px-3 py-2 font-bold">إضافة</button>:<span className="text-xs text-[var(--color-text-secondary)]">{p.relation.status==="accepted"?<Link href={"/messages/"+p.id} className="text-[var(--color-accent)]">مراسلة</Link>:p.relation.outgoing?"تم الإرسال":"بانتظار ردك"}</span>}</div>)}</div>
    </section>
    {loading?<p className="text-[var(--color-text-secondary)]">جاري التحميل...</p>:<>
      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-5 mb-6"><h2 className="font-bold text-white mb-4">طلبات واردة ({incoming.length})</h2>{incoming.length===0?<p className="text-sm text-[var(--color-text-secondary)]">لا توجد طلبات جديدة.</p>:incoming.map(r=><div key={r.id} className="flex justify-between items-center gap-3 py-2">{person(r.sender!)}<div className="flex gap-2"><button onClick={()=>void act("/api/friends","PATCH",{requestId:r.id,action:"accept"})} className="text-sm bg-white text-black rounded-lg px-3 py-2">قبول</button><button onClick={()=>void act("/api/friends","PATCH",{requestId:r.id,action:"reject"})} className="text-sm border border-[var(--color-border)] text-white rounded-lg px-3 py-2">رفض</button></div></div>)}</section>
      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-5 mb-6"><h2 className="font-bold text-white mb-4">أصدقائي ({friends.length})</h2>{friends.length===0?<p className="text-sm text-[var(--color-text-secondary)]">قائمة أصدقائك فارغة حالياً.</p>:friends.map(f=><div key={f.requestId} className="flex justify-between items-center gap-3 py-2">{person(f.user)}<div className="flex gap-3 items-center"><Link href={"/messages/"+f.user.id} className="text-xs text-[var(--color-accent)]">مراسلة</Link><button onClick={()=>void act("/api/friends?requestId="+f.requestId,"DELETE")} className="text-xs text-red-400">إزالة</button></div></div>)}</section>
      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-5"><h2 className="font-bold text-white mb-4">طلبات مرسلة ({outgoing.length})</h2>{outgoing.length===0?<p className="text-sm text-[var(--color-text-secondary)]">لا توجد طلبات معلّقة.</p>:outgoing.map(r=><div key={r.id} className="py-2">{person(r.receiver!)}</div>)}</section>
    </>}
  </div></main>;
}