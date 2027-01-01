"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import ProfileView, { type ProfileData } from "@/components/profile-view";
import { useLang } from "@/lib/i18n";

type User = ProfileData["user"] & { id: string; email: string };

export default function ProfilePage() {
  const router=useRouter();
  const {tr}=useLang();
  const [extra,setExtra]=useState<Pick<ProfileData,"favorites"|"lists">&{isPublic:boolean}>({favorites:[],lists:[],isPublic:false});
  const [user,setUser]=useState<User|null>(null);
  const [form,setForm]=useState({name:"",image:"",banner:"",bio:"",favoriteGenre:""});
  const [editing,setEditing]=useState(false);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [message,setMessage]=useState("");
  const avatarRef=useRef<HTMLInputElement>(null);
  const bannerRef=useRef<HTMLInputElement>(null);

  async function load(){
    const response=await fetch("/api/profile");
    const data=await response.json();
    if(response.status===401){router.replace("/auth");return;}
    if(!response.ok)throw new Error(data.error||"تعذر تحميل الملف الشخصي");
    setUser(data.user);
    setExtra({favorites:data.favorites,lists:data.lists,isPublic:data.isPublic});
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

  async function mutate(url:string,method:string,body?:unknown){
    setMessage("");
    const response=await fetch(url,{method,headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
    if(!response.ok){setMessage(tr("تعذر تنفيذ العملية","Something went wrong"));return;}
    await load().catch(e=>setMessage(e.message));
  }
  async function share(){
    const url=location.origin+"/users/"+user!.id;
    try{await navigator.clipboard.writeText(url);setMessage(tr("تم نسخ الرابط","Link copied"));}catch{setMessage(url);}
  }

  if(loading)return <main className="lb grid place-items-center">{tr("جاري التحميل...","Loading...")}</main>;
  if(!user)return <main className="lb grid place-items-center"><div>{message||tr("تعذر تحميل الحساب","Couldn't load the account")} <Link href="/auth">{tr("تسجيل الدخول","Sign in")}</Link></div></main>;

  return <main>
    <ProfileView
      data={{user,favorites:extra.favorites,lists:extra.lists}}
      owner={{
        createList:name=>void mutate("/api/lists","POST",{name}),
        deleteList:id=>{if(confirm(tr("حذف القائمة؟","Delete this list?")))void mutate("/api/lists?id="+id,"DELETE");},
        removeFromList:(listId,gameId)=>void mutate("/api/lists","PATCH",{listId,gameId,on:false}),
        removeFavorite:gameId=>void mutate("/api/favorites","POST",{gameId,on:false}),
      }}
      actions={<>
        <button type="button" className="lb-btn" onClick={()=>setEditing(!editing)}>{editing?tr("إغلاق","Close"):tr("تعديل الملف","Edit profile")}</button>
        <button type="button" className="lb-btn" onClick={()=>void mutate("/api/profile","POST",{isPublic:!extra.isPublic})}>{extra.isPublic?tr("الملف عام ✓","Public ✓"):tr("اجعل الملف عاماً","Make public")}</button>
        {extra.isPublic&&<button type="button" className="lb-btn" onClick={()=>void share()}>{tr("نسخ رابط المشاركة","Copy share link")}</button>}
        <Link href="/friends" className="lb-link">{tr("الأصدقاء","Friends")}</Link>
        <Link href="/following" className="lb-link">{tr("المتابعة","Following")}</Link>
        <button type="button" className="lb-link" onClick={()=>void signOut()}>{tr("خروج","Sign out")}</button>
        {message&&<p role="status">{message}</p>}
        {editing&&<form onSubmit={save} className="lb-edit" style={{width:"100%"}}>
          <label>{tr("الاسم","Name")}<input value={form.name} maxLength={60} onChange={e=>setForm({...form,name:e.target.value})}/></label>
          <label>{tr("نبذة","Bio")}<textarea rows={3} maxLength={500} value={form.bio} onChange={e=>setForm({...form,bio:e.target.value})}/></label>
          <label>{tr("النوع المفضل","Favorite genre")}<input value={form.favoriteGenre} maxLength={80} onChange={e=>setForm({...form,favoriteGenre:e.target.value})}/></label>
          <label>{tr("الصورة الشخصية","Avatar")}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>upload(e.target.files?.[0],"image")}/></label>
          <label>{tr("صورة الغلاف","Banner")}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>upload(e.target.files?.[0],"banner")}/></label>
          <button className="lb-btn" disabled={saving}>{saving?tr("جاري الحفظ...","Saving..."):tr("حفظ","Save")}</button>
        </form>}
      </>}
    />
  </main>;
}
