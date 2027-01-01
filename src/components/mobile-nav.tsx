"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n";

const items = [
  { href: "/", label: "الرئيسية", en: "Home", icon: "⌂" },
  { href: "/profile", label: "مكتبتي", en: "Profile", icon: "▤" },
  { href: "/friends", label: "المجتمع", en: "Community", icon: "♧" },
  { href: "/explore", label: "استكشف", en: "Explore", icon: "⌕" },

  { href: "/messages", label: "الرسائل", en: "Messages", icon: "✉" },
  { href: "/updates", label: "التحديثات", en: "Updates", icon: "↗" },
];

function MobileNavContent() {
  const pathname = usePathname();
  const { tr } = useLang();
  if (pathname.startsWith("/auth")) return null;

  return (
    <nav className="global-mobile-nav" aria-label="التنقل الرئيسي">
      {items.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={active ? "global-mobile-nav-item global-mobile-nav-active" : "global-mobile-nav-item"}>
            <span aria-hidden="true">{item.icon}</span>
            <small>{tr(item.label, item.en)}</small>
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
