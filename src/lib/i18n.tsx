"use client";

import { useEffect, useSyncExternalStore } from "react";

type Lang = "ar" | "en";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const read = (): Lang => { try { return localStorage.getItem("ks-lang") === "en" ? "en" : "ar"; } catch { return "ar"; } };

export function useLang() {
  const lang = useSyncExternalStore(subscribe, read, () => "ar" as Lang);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const tr = (ar: string, en: string) => (lang === "ar" ? ar : en);
  const toggle = () => {
    try { localStorage.setItem("ks-lang", lang === "ar" ? "en" : "ar"); } catch {}
    listeners.forEach((fn) => fn());
  };
  return { lang, tr, toggle };
}
