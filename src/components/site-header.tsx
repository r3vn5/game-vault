"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links=[{href:"/explore",label:"استكشف"},{href:"/profile",label:"مكتبتي"},{href:"/friends",label:"المجتمع"},{href:"/messages",label:"الرسائل"}];

export default function SiteHeader(){
 const path=usePathname();
 if(path==="/"||path.startsWith("/auth"))return null;
 return <header className="ks-sub-header"><div className="ks-sub-header-inner"><Link href="/" className="ks-sub-brand"><span>ك</span><b>كشكول<i>.</i></b></Link><nav aria-label="التنقل">{links.map(item=><Link key={item.href} href={item.href} className={path===item.href||path.startsWith(item.href+"/")?"active":""}>{item.label}</Link>)}</nav><Link href="/profile" className="ks-sub-account">حسابي ↗</Link></div></header>;
}
