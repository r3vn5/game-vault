"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n";

const links=[{href:"/explore",label:"استكشف",en:"Explore"},{href:"/profile",label:"مكتبتي",en:"Profile"},{href:"/friends",label:"المجتمع",en:"Community"},{href:"/messages",label:"الرسائل",en:"Messages"}];

export default function SiteHeader(){
 const path=usePathname();
 const {lang,tr,toggle}=useLang();
 if(path==="/"||path.startsWith("/auth"))return null;
 return <header className="ks-sub-header"><div className="ks-sub-header-inner"><Link href="/" className="ks-sub-brand"><span>ك</span><b>كشكول<i>.</i></b></Link><nav aria-label="التنقل">{links.map(item=><Link key={item.href} href={item.href} className={path===item.href||path.startsWith(item.href+"/")?"active":""}>{tr(item.label,item.en)}</Link>)}</nav><div style={{display:"flex",gap:12,alignItems:"center"}}><button type="button" onClick={toggle} className="ks-lang">{lang==="ar"?"EN":"ع"}</button><Link href="/profile" className="ks-sub-account">{tr("حسابي","Account")} ↗</Link></div></div></header>;
}
