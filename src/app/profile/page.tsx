"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

type GameInfo = { id: number; name: string; coverUrl: string | null };
type LibraryItem = { id: string; status: string; hours: number | null; rating: number | null; game: GameInfo };
type User = { name: string | null; email: string; image: string | null; banner: string | null; bio: string | null; favoriteGenre: string | null; library: LibraryItem[] };

export default function ProfilePage() {
  const router=useRouter();
  const [user,setUser]=useState<User|null>(null);
  const [form,setForm]=useState({name:"",image:"",banner:"",bio:"",favoriteGenre:""});
  const [editing,setEditing]=useState(false);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [message,setMessage]=useState("");
  const [tab,setTab]=useState("all");
  const [libraryQuery,setLibraryQuery]=useState("");
  const [sort,setSort]=useState("recent");
  const avatarRef=useRef<HTMLInputElement>(null);
  const bannerRef=useRef<HTMLInputElement>(null);

  async function load(){
    const response=await fetch("/api/profile");
    const data=await response.json();
    if(response.status===401){router.replace("/auth");return;}
    if(!response.ok)throw new Error(data.error||"تعذر تحميل الملف الشخصي");
    setUser(data.user);
    setForm({name:data.user.name||"",image:data.user.image||"",banner:data.user.banner||"",bio:data.user.bio||"",favoriteGenre:data.user.favoriteGenre||""});
  }
  useEffect(()=>{load().catch(e=>setMessage(e.message)).finally(()=>setLoading(false));},[]);

  async function upload(file:File|undefined,field:"image"|"banner"){
    if(!file)return;
    const body=new FormData();body.append("file",file);
    setMessage("جاري رفع الصورة...");
    const response=await fetch("/api/upload",{method:"POST",body});
    const data=await response.json();
    if(!response.ok){setMessage(data.error||"فشل رفع الصورة");return;}
    setForm(f=>({...f,[field]:data.url}));setMessage("تم رفع الصورة بنجاح");
  }
  async function save(e:FormEvent){
    e.preventDefault();setSaving(true);setMessage("");
    try{
      const response=await fetch("/api/profile",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(form)});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"فشل الحفظ");
      setUser({...data.user,library:user?.library||[]});setEditing(false);setMessage("تم حفظ الملف الشخصي");
    }catch(e){setMessage(e instanceof Error?e.message:"حدث خطأ");}
    finally{setSaving(false);}
  }
  async function signOut(){await authClient.signOut();router.replace("/auth");router.refresh();}

  if(loading)return <main className="gv-page min-h-screen grid place-items-center text-white">جاري التحميل...</main>;
  if(!user)return <main className="gv-page min-h-screen grid place-items-center text-white"><div>{message||"تعذر تحميل الحساب"} <Link href="/auth" className="text-[var(--color-accent)]">تسجيل الدخول</Link></div></main>;

  const library=user.library||[];
  const completed=library.filter(g=>g.status==="completed").length;
  const hours=library.reduce((sum,g)=>sum+(g.hours||0),0);
  const ratings=library.map(g=>g.rating).filter((x):x is number=>x!==null&&x>0);
  const avg=ratings.length?ratings.reduce((a,b)=>a+b,0)/ratings.length:0;
  const visible=useMemo(()=>library.filter(g=>(tab==="all"||g.status===tab)&&g.game.name.toLowerCase().includes(libraryQuery.trim().toLowerCase())).sort((a,b)=>sort==="name"?a.game.name.localeCompare(b.game.name):sort==="rating"?(b.rating??-1)-(a.rating??-1):sort==="hours"?(b.hours??0)-(a.hours??0):library.indexOf(b)-library.indexOf(a)),[library,tab,libraryQuery,sort]);

  return <main className="gv-page min-h-screen bg-[var(--color-bg-primary)] pb-20">
    <div className="max-w-5xl mx-auto px-4 pt-6 flex justify-between"><Link href="/" className="text-sm text-[var(--color-text-secondary)]">← الرئيسية</Link><div className="flex gap-4"><Link href="/friends" className="text-sm text-[var(--color-accent)]">الأصدقاء</Link><Link href="/following" className="text-sm text-[var(--color-accent)]">المتابعة</Link><Link href="/messages" className="text-sm text-[var(--color-accent)]">الرسائل</Link><button onClick={signOut} className="text-sm text-red-400">تسجيل الخروج</button></div></div>
    <div className="mt-6 h-48 sm:h-64 bg-[var(--color-bg-secondary)] overflow-hidden">{user.banner?<img src={user.banner} alt="غلاف الحساب" className="w-full h-full object-cover"/>:null}</div>
    <div className="max-w-5xl mx-auto px-4">
      <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-end -mt-14 mb-8">
        <img src={user.image||"https://api.dicebear.com/7.x/initials/svg?seed=Player"} alt="" className="w-28 h-28 rounded-full border-4 border-[var(--color-bg-primary)] bg-[var(--color-bg-secondary)] object-cover"/>
        <div className="flex-1 text-right"><span className="text-xs tracking-[.2em] text-[var(--color-accent)]">PLAYER JOURNAL / MY COLLECTION</span><h1 className="text-3xl font-bold text-white">{user.name||"Player"}</h1><p className="text-sm text-[var(--color-text-secondary)]">{user.email}</p><p className="mt-2 text-[var(--color-text-secondary)]">{user.bio||"لم تضف نبذة بعد."}</p></div>
        <button onClick={()=>setEditing(!editing)} className="rounded-lg bg-white text-black px-4 py-2 font-bold text-sm">{editing?"إغلاق التعديل":"تعديل الملف"}</button>
      </div>
      {message&&<p className="mb-5 text-sm text-[var(--color-accent)]">{message}</p>}
      {editing&&<form onSubmit={save} className="mb-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-5 space-y-4">
        <label className="block text-sm text-white">الاسم<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} maxLength={60} className="mt-2 w-full rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] p-3"/></label>
        <div><p className="text-sm text-white mb-2">صورة الغلاف</p><button type="button" onClick={()=>bannerRef.current?.click()} className="w-full h-28 rounded-lg border border-dashed border-[var(--color-border)] overflow-hidden">{form.banner?<img src={form.banner} alt="" className="w-full h-full object-cover"/>:"اختيار صورة"}</button><input ref={bannerRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={e=>upload(e.target.files?.[0],"banner")}/></div>
        <div><p className="text-sm text-white mb-2">الصورة الشخصية</p><button type="button" onClick={()=>avatarRef.current?.click()} className="w-24 h-24 rounded-full border border-dashed border-[var(--color-border)] overflow-hidden">{form.image?<img src={form.image} alt="" className="w-full h-full object-cover"/>:"اختيار"}</button><input ref={avatarRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={e=>upload(e.target.files?.[0],"image")}/></div>
        <label className="block text-sm text-white">نبذة<textarea value={form.bio} onChange={e=>setForm({...form,bio:e.target.value})} maxLength={500} rows={3} className="mt-2 w-full rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] p-3"/></label>
        <label className="block text-sm text-white">النوع المفضل<input value={form.favoriteGenre} onChange={e=>setForm({...form,favoriteGenre:e.target.value})} maxLength={80} className="mt-2 w-full rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] p-3"/></label>
        <button disabled={saving} className="rounded-lg bg-white text-black font-bold px-6 py-3 disabled:opacity-50">{saving?"جاري الحفظ...":"حفظ التغييرات"}</button>
      </form>}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">{[{label:"الألعاب",value:library.length},{label:"مكتملة",value:completed},{label:"ساعات اللعب",value:hours},{label:"متوسط التقييم",value:avg?avg.toFixed(1):"—"}].map(x=><div key={x.label} className="rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] p-4 text-center"><p className="text-2xl font-bold text-white">{x.value}</p><p className="text-xs text-[var(--color-text-secondary)] mt-1">{x.label}</p></div>)}</div>
      <section className="mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] p-4"><div className="flex flex-col sm:flex-row gap-3"><input value={libraryQuery} onChange={e=>setLibraryQuery(e.target.value)} placeholder="ابحث داخل مكتبتك..." className="min-w-0 flex-1 rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-4 py-3 text-sm text-white outline-none"/><select value={sort} onChange={e=>setSort(e.target.value)} className="rounded-lg bg-[var(--color-bg-primary)] border border-[var(--color-border)] px-4 py-3 text-sm text-white"><option value="recent">الأحدث إضافة</option><option value="name">الاسم: أ–ي</option><option value="rating">أعلى تقييم شخصي</option><option value="hours">أكثر ساعات لعب</option></select></div><div className="flex gap-5 border-b border-[var(--color-border)] mt-5 overflow-x-auto">{[{id:"all",label:"الكل"},{id:"playing",label:"ألعبها الآن"},{id:"completed",label:"أنهيتها"},{id:"backlog",label:"لاحقاً"},{id:"dropped",label:"متروكة"}].map(x=><button key={x.id} onClick={()=>setTab(x.id)} className={"pb-3 whitespace-nowrap text-sm "+(tab===x.id?"text-white border-b-2 border-[var(--color-accent)]":"text-[var(--color-text-secondary)]")}>{x.label}</button>)}</div></section>
      {visible.length===0?<p className="text-center text-[var(--color-text-secondary)] py-12">{library.length===0?"مكتبتك فارغة. افتح أي لعبة واضغط حفظ في مكتبتي حتى تبدأ تجمع تجاربك.":"ماكو ألعاب تطابق البحث أو التصنيف الحالي."}</p>:<div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">{visible.map(item=><Link href={"/games/"+item.game.id} key={item.id} className="group"><div className="aspect-[3/4] rounded-lg overflow-hidden bg-[var(--color-bg-secondary)]">{item.game.coverUrl?<img src={item.game.coverUrl} alt={item.game.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform"/>:<div className="p-3 text-white">{item.game.name}</div>}</div><p className="text-sm text-white mt-2 line-clamp-2">{item.game.name}</p><div className="mt-1 flex justify-between gap-2 text-[10px] text-[var(--color-text-secondary)]"><span>{item.status==="playing"?"ألعبها الآن":item.status==="completed"?"مكتملة":item.status==="dropped"?"متروكة":"لاحقاً"}</span>{item.rating!=null&&<span className="text-[var(--color-accent)]">{item.rating}/10</span>}</div></Link>)}</div>}
    </div>
  </main>;
}
