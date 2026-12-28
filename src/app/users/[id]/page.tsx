"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type GameItem = { id: string; status: string; hours: number | null; rating: number | null; game: { id: number; name: string; coverUrl: string | null; metacritic: number | null } };
type PublicUser = { id: string; name: string | null; image: string | null; banner: string | null; bio: string | null; favoriteGenre: string | null; library: GameItem[]; _count: { followers: number; following: number } };

function PublicUserContent() {
  const { id } = useParams<{ id: string }>();
  const [user,setUser]=useState<PublicUser|null>(null);
  const [isFollowing,setIsFollowing]=useState(false);
  const [isFriend,setIsFriend]=useState(false);
  const [isSelf,setIsSelf]=useState(false);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");

  async function load() {
    const response=await fetch("/api/users/"+id);
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||"تعذر تحميل الحساب");
    setUser(data.user);setIsFollowing(!!data.isFollowing);setIsFriend(!!data.isFriend);setIsSelf(!!data.isSelf);
  }
  useEffect(()=>{load().catch(e=>setMessage(e.message)).finally(()=>setLoading(false));},[id]);

  async function follow() {
    setBusy(true);setMessage("");
    const response=await fetch("/api/follows"+(isFollowing?"?userId="+id:""),{method:isFollowing?"DELETE":"POST",headers:{"Content-Type":"application/json"},body:isFollowing?undefined:JSON.stringify({userId:id})});
    const data=await response.json();setBusy(false);
    if(!response.ok){setMessage(data.error||"تعذر تنفيذ العملية");return;}
    setIsFollowing(!isFollowing);
    setUser(current=>current?({...current,_count:{...current._count,followers:current._count.followers+(isFollowing?-1:1)}}):current);
  }
  async function addFriend() {
    setBusy(true);setMessage("");
    const response=await fetch("/api/friends",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({receiverId:id})});
    const data=await response.json();setBusy(false);setMessage(response.ok?"تم إرسال طلب الصداقة":data.error||"تعذر إرسال الطلب");
  }

  if(loading)return <main className="min-h-screen grid place-items-center text-white">جاري تحميل الحساب...</main>;
  if(!user)return <main className="min-h-screen grid place-items-center text-white">{message||"الحساب غير موجود"}</main>;
  const library=user.library||[];
  return <main className="min-h-screen bg-[var(--color-bg-primary)] pb-20">
    <div className="max-w-5xl mx-auto px-4 pt-6 flex justify-between"><Link href="/" className="text-sm text-[var(--color-text-secondary)]">← الرئيسية</Link><Link href="/friends" className="text-sm text-[var(--color-accent)]">الأصدقاء</Link></div>
    <div className="mt-6 h-48 sm:h-64 bg-[var(--color-bg-secondary)] overflow-hidden">{user.banner?<img src={user.banner} alt="" className="w-full h-full object-cover"/>:null}</div>
    <div className="max-w-5xl mx-auto px-4">
      <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-end -mt-14 mb-8">
        <img src={user.image||"https://api.dicebear.com/7.x/initials/svg?seed=Player"} alt="" className="w-28 h-28 rounded-full border-4 border-[var(--color-bg-primary)] bg-[var(--color-bg-secondary)] object-cover"/>
        <div className="flex-1"><h1 className="text-3xl font-bold text-white">{user.name||"Player"}</h1><p className="mt-2 text-[var(--color-text-secondary)]">{user.bio||"لم يضف هذا اللاعب نبذة بعد."}</p>{user.favoriteGenre&&<p className="text-sm text-[var(--color-accent)] mt-2">النوع المفضل: {user.favoriteGenre}</p>}</div>
        {!isSelf&&<div className="flex flex-wrap gap-2"><button disabled={busy} onClick={()=>void follow()} className="rounded-lg bg-white text-black px-4 py-2 font-bold text-sm disabled:opacity-50">{isFollowing?"إلغاء المتابعة":"متابعة"}</button>{!isFriend&&<button disabled={busy} onClick={()=>void addFriend()} className="rounded-lg border border-[var(--color-border)] text-white px-4 py-2 text-sm disabled:opacity-50">إضافة صديق</button>}{isFriend&&<Link href={"/messages/"+id} className="rounded-lg border border-[var(--color-border)] text-white px-4 py-2 text-sm">مراسلة</Link>}</div>}
        {isSelf&&<Link href="/profile" className="rounded-lg bg-white text-black px-4 py-2 font-bold text-sm">تعديل حسابي</Link>}
      </div>
      {message&&<p className="mb-5 text-sm text-[var(--color-accent)]">{message}</p>}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {[{label:"الألعاب",value:library.length},{label:"المتابعون",value:user._count.followers},{label:"يتابع",value:user._count.following},{label:"مكتملة",value:library.filter(g=>g.status==="completed").length}].map(x=><div key={x.label} className="rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] p-4 text-center"><p className="text-2xl font-bold text-white">{x.value}</p><p className="text-xs text-[var(--color-text-secondary)] mt-1">{x.label}</p></div>)}
      </div>
      <h2 className="text-xl font-bold text-white mb-5">مكتبة الألعاب</h2>
      {library.length===0?<p className="text-center text-[var(--color-text-secondary)] py-12">لم يضف هذا اللاعب ألعاباً إلى مكتبته بعد.</p>:<div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">{library.map(item=><Link href={"/games/"+item.game.id} key={item.id} className="group"><div className="aspect-[3/4] rounded-lg overflow-hidden bg-[var(--color-bg-secondary)]">{item.game.coverUrl?<img src={item.game.coverUrl} alt={item.game.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform"/>:<div className="p-3 text-white">{item.game.name}</div>}</div><p className="text-sm text-white mt-2 line-clamp-2">{item.game.name}</p><div className="mt-1 flex flex-wrap gap-2">{item.rating!=null&&<p className="text-xs text-[var(--color-accent)]">تقييمه: {item.rating}/10</p>}{item.game.metacritic!=null&&<p className="text-xs text-emerald-300">Metacritic: {item.game.metacritic}/100</p>}</div></Link>)}</div>}
    </div>
  </main>;
}

export default function PublicUserPage(){
  return <Suspense fallback={<main className="min-h-screen grid place-items-center text-white">جاري تحميل الحساب...</main>}><PublicUserContent /></Suspense>;
}
