import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import MobileNav from "@/components/mobile-nav";
import SiteHeader from "@/components/site-header";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "كشكول — دفتر اكتشافات اللاعب",
  description: "كشكولك الشخصي للألعاب: اكتشف تجارب تستحق، رتّب مكتبتك، وشارك تقييماتك مع أصدقائك.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-screen flex flex-col">
        <Suspense fallback={null}><SiteHeader /></Suspense>
        {children}
        <MobileNav />
      </body>
    </html>
  );
}
