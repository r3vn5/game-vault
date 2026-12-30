"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Person={id:string;name:string|null;image:string|null};
export default function FollowingPage(){
  const router=useRouter();
  const [tab,setTab]=useState<"following"|"followers">("following");
  const [users,setUsers]=useState<Person[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  async function load(){
    setLoading(true);setError("");
    const response=await fetch("/api/follows?type="+tab);
    const data=await response.json();
    if(response.status===401){router.replace("/auth");return;}
    if(!response.ok){setError(data.error||"تعذر تحميل القائمة");setLoading(false);return;}
    setUsers(data.users||[]);setLoading(false);
  }
  useEffect(()=>{load();},[tab]);
  return <main className="gv-page min-h-screen bg-[var(--color-bg-primary)] px-4 py-10"><div className="max-w-3xl mx-auto">
    <div className="flex justify-between items-center mb-8"><div><Link href="/" className="text-sm text-[var(--color-text-secondary)]">← الرئيسية</Link><h1 className="text-3xl font-bold text-white mt-3">المتابعة</h1></div><Link href="/friends" className="text-sm text-[var(--color-accent)]">الأصدقاء</Link></div>
    <div className="flex gap-2 border-b border-[var(--color-border)] mb-5"><button onClick={()=>setTab("following")} className={"px-4 py-3 text-sm "+(tab==="following"?"text-white border-b-2 border-[var(--color-accent)]":"text-[var(--color-text-secondary)]")}>أتابعهم</button><button onClick={()=>setTab("followers")} className={"px-4 py-3 text-sm "+(tab==="followers"?"text-white border-b-2 border-[var(--color-accent)]":"text-[var(--color-text-secondary)]")}>يتابعونني</button></div>
    <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-4">
      {error&&<p className="text-sm text-red-400 p-3">{error}</p>}
      {loading?<p className="text-[var(--color-text-secondary)] p-4">جاري التحميل...</p>:users.length===0?<p className="text-center text-[var(--color-text-secondary)] py-12">القائمة فارغة حالياً.</p>:users.map(user=><Link key={user.id} href={"/users/"+user.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-[var(--color-bg-primary)]"><img src={user.image||"https://api.dicebear.com/7.x/initials/svg?seed=Player"} alt="" className="w-11 h-11 rounded-full object-cover"/><span className="text-white font-semibold">{user.name||"Player"}</span><span className="mr-auto text-xs text-[var(--color-accent)]">عرض الحساب</span></Link>)}
    </section>
  </div></main>;
}
