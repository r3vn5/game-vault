"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Person={id:string;name:string|null;image:string|null};
type Conversation={user:Person;lastMessage:{senderId:string;content:string;createdAt:string}};

export default function MessagesPage(){
  const router=useRouter();
  const [items,setItems]=useState<Conversation[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  async function load(){
    const response=await fetch("/api/messages");
    const data=await response.json();
    if(response.status===401){router.replace("/auth");return;}
    if(!response.ok)throw new Error(data.error||"تعذر تحميل الرسائل");
    setItems(data.conversations||[]);
  }
  useEffect(()=>{load().catch(e=>setError(e.message)).finally(()=>setLoading(false));const timer=setInterval(()=>load().catch(()=>{}),7000);return()=>clearInterval(timer);},[]);
  return <main className="gv-page min-h-screen bg-[var(--color-bg-primary)] px-4 py-10"><div className="max-w-3xl mx-auto">
    <div className="flex justify-between items-center mb-8"><div><Link href="/" className="text-sm text-[var(--color-text-secondary)]">← الرئيسية</Link><h1 className="text-3xl font-bold text-white mt-3">الرسائل</h1></div><Link href="/friends" className="text-sm text-[var(--color-accent)]">الأصدقاء</Link></div>
    {error&&<p className="text-sm text-red-400 mb-4">{error}</p>}
    <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-4">
      {loading?<p className="text-[var(--color-text-secondary)] p-4">جاري التحميل...</p>:items.length===0?<div className="text-center py-12"><p className="text-white font-semibold">ما عندك محادثات بعد</p><p className="text-sm text-[var(--color-text-secondary)] mt-2">أضف أصدقاء وابدأ مراسلتهم من ملفاتهم الشخصية.</p><Link href="/friends" className="inline-block mt-4 rounded-lg bg-white text-black px-4 py-2 text-sm font-bold">اكتشف لاعبين</Link></div>:items.map(item=><Link key={item.user.id} href={"/messages/"+item.user.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-[var(--color-bg-primary)] transition-colors"><img src={item.user.image||"https://api.dicebear.com/7.x/initials/svg?seed=Player"} alt="" className="w-12 h-12 rounded-full object-cover"/><div className="min-w-0 flex-1"><p className="text-white font-semibold">{item.user.name||"Player"}</p><p className="text-sm text-[var(--color-text-secondary)] truncate">{item.lastMessage.content}</p></div><time className="text-xs text-[var(--color-text-secondary)]">{new Date(item.lastMessage.createdAt).toLocaleDateString("ar-IQ")}</time></Link>)}
    </section>
  </div></main>;
}
