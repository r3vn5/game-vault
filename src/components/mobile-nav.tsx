"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "الرئيسية", icon: "⌂" },
  { href: "/profile", label: "مكتبتي", icon: "▤" },
  { href: "/friends", label: "الأصدقاء", icon: "♧" },
  { href: "/following", label: "المتابعة", icon: "◎" },
  { href: "/messages", label: "الرسائل", icon: "✉" },
  { href: "/updates", label: "التحديثات", icon: "↗" },
];

function MobileNavContent() {
  const pathname = usePathname();
  if (pathname.startsWith("/auth")) return null;

  return (
    <nav className="global-mobile-nav" aria-label="التنقل الرئيسي">
      {items.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={active ? "global-mobile-nav-item global-mobile-nav-active" : "global-mobile-nav-item"}>
            <span aria-hidden="true">{item.icon}</span>
            <small>{item.label}</small>
          </Link>
        );
      })}
    </nav>
  );
}

export default function MobileNav() {
  return (
    <Suspense fallback={null}>
      <MobileNavContent />
    </Suspense>
  );
}
