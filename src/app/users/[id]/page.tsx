"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ProfileView, { type ProfileData } from "@/components/profile-view";
import { useLang } from "@/lib/i18n";

function PublicUserContent() {
  const { id } = useParams<{ id: string }>();
  const {tr}=useLang();
  const [user,setUser]=useState<ProfileData["user"]|null>(null);
  const [extra,setExtra]=useState<Pick<ProfileData,"favorites"|"lists">>({favorites:[],lists:[]});
  const [signedIn,setSignedIn]=useState(false);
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
    setUser(data.user);setExtra({favorites:data.favorites??[],lists:data.lists??[]});setSignedIn(!!data.viewer);setIsFollowing(!!data.isFollowing);setIsFriend(!!data.isFriend);setIsSelf(!!data.isSelf);
  }
  useEffect(()=>{load().catch(e=>setMessage(e.message)).finally(()=>setLoading(false));},[id]);

  async function follow() {
    setBusy(true);setMessage("");
    const response=await fetch("/api/follows"+(isFollowing?"?userId="+id:""),{method:isFollowing?"DELETE":"POST",headers:{"Content-Type":"application/json"},body:isFollowing?undefined:JSON.stringify({userId:id})});
    const data=await response.json();setBusy(false);
    if(!response.ok){setMessage(data.error||"تعذر تنفيذ العملية");return;}
    setIsFollowing(!isFollowing);
    setUser(current=>current?({...current,_count:{...current._count!,followers:current._count!.followers+(isFollowing?-1:1)}}):current);
  }
  async function addFriend() {
    setBusy(true);setMessage("");
    const response=await fetch("/api/friends",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({receiverId:id})});
    const data=await response.json();setBusy(false);setMessage(response.ok?"تم إرسال طلب الصداقة":data.error||"تعذر إرسال الطلب");
  }

  if(loading)return <main className="lb grid place-items-center">{tr("جاري التحميل...","Loading...")}</main>;
  if(!user)return <main className="lb grid place-items-center">{message||tr("الحساب غير موجود","Account not found")}</main>;
  return <main>
    <ProfileView data={{user,...extra}} actions={<>
      {!signedIn&&<Link href="/auth" className="lb-btn">{tr("سجّل الدخول","Sign in")}</Link>}
      {signedIn&&!isSelf&&<><button type="button" className="lb-btn" disabled={busy} onClick={()=>void follow()}>{isFollowing?tr("إلغاء المتابعة","Unfollow"):tr("متابعة","Follow")}</button>{!isFriend?<button type="button" className="lb-btn" disabled={busy} onClick={()=>void addFriend()}>{tr("إضافة صديق","Add friend")}</button>:<Link href={"/messages/"+id} className="lb-btn">{tr("مراسلة","Message")}</Link>}</>}
      {isSelf&&<Link href="/profile" className="lb-btn">{tr("تعديل حسابي","Edit my profile")}</Link>}
      {message&&<p role="status">{message}</p>}
    </>}/>
  </main>;
}

export default function PublicUserPage(){
  return <Suspense fallback={<main className="gv-page min-h-screen grid place-items-center text-white">جاري تحميل الحساب...</main>}><PublicUserContent /></Suspense>;
}
