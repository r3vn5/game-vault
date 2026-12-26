"use client";

import { FormEvent, Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

type Person={id:string;name:string|null;image:string|null};
type Message={id:string;senderId:string;receiverId:string;content:string;createdAt:string;readAt:string|null};

function ChatContent(){
  const {userId}=useParams<{userId:string}>();
  const router=useRouter();
  const [other,setOther]=useState<Person|null>(null);
  const [messages,setMessages]=useState<Message[]>([]);
  const [text,setText]=useState("");
  const [error,setError]=useState("");
  const [sending,setSending]=useState(false);
  const bottom=useRef<HTMLDivElement>(null);
  const load=useCallback(async()=>{
    const response=await fetch("/api/messages?with="+encodeURIComponent(userId));
    const data=await response.json();
    if(response.status===401){router.replace("/auth");return;}
    if(!response.ok)throw new Error(data.error||"تعذر تحميل المحادثة");
    setOther(data.other);setMessages(data.messages||[]);
  },[userId,router]);
  useEffect(()=>{load().catch(e=>setError(e.message));const timer=setInterval(()=>load().catch(()=>{}),4000);return()=>clearInterval(timer);},[load]);
  useEffect(()=>{bottom.current?.scrollIntoView({behavior:"smooth"});},[messages.length]);
  async function send(e:FormEvent){
    e.preventDefault();if(!text.trim()||sending)return;
    setSending(true);setError("");
    const response=await fetch("/api/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({receiverId:userId,content:text})});
    const data=await response.json();setSending(false);
    if(!response.ok){setError(data.error||"تعذر إرسال الرسالة");return;}
    setText("");await load();
  }
  return <main className="min-h-screen bg-[var(--color-bg-primary)] px-4 py-6"><div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-3rem)]">
    <header className="flex items-center gap-3 border-b border-[var(--color-border)] pb-4"><Link href="/messages" className="text-[var(--color-text-secondary)]">←</Link>{other&&<><img src={other.image||"https://api.dicebear.com/7.x/initials/svg?seed=Player"} alt="" className="w-10 h-10 rounded-full object-cover"/><div className="flex-1"><Link href={"/users/"+other.id} className="text-white font-bold">{other.name||"Player"}</Link><p className="text-xs text-[var(--color-text-secondary)]">محادثة خاصة</p></div></>}</header>
    {error&&<p className="text-sm text-red-400 py-3">{error}</p>}
    <section className="flex-1 overflow-y-auto py-5 space-y-3">
      {messages.length===0&&<p className="text-center text-sm text-[var(--color-text-secondary)] py-12">ابدأ المحادثة برسالة لطيفة 👋</p>}
      {messages.map(m=><div key={m.id} className={"flex "+(m.senderId===other?.id?"justify-start":"justify-end")}><div className={"max-w-[82%] rounded-2xl px-4 py-3 "+(m.senderId===other?.id?"bg-[var(--color-bg-secondary)] text-white rounded-tr-sm":"bg-white text-black rounded-tl-sm")}><p className="whitespace-pre-wrap break-words text-sm">{m.content}</p><time className={"block text-[10px] mt-2 "+(m.senderId===other?.id?"text-[var(--color-text-secondary)]":"text-gray-500")}>{new Date(m.createdAt).toLocaleTimeString("ar-IQ",{hour:"2-digit",minute:"2-digit"})}</time></div></div>)}
      <div ref={bottom}/>
    </section>
    <form onSubmit={send} className="flex gap-2 border-t border-[var(--color-border)] pt-4"><input value={text} onChange={e=>setText(e.target.value)} maxLength={2000} placeholder="اكتب رسالة..." className="flex-1 min-w-0 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-border)] px-4 py-3 text-white outline-none"/><button disabled={sending||!text.trim()} className="rounded-xl bg-white text-black px-5 font-bold disabled:opacity-50">{sending?"...":"إرسال"}</button></form>
  </div></main>;
}


export default function ChatPage(){
  return <Suspense fallback={<main className="min-h-screen grid place-items-center text-white">جاري فتح المحادثة...</main>}><ChatContent /></Suspense>;
}
