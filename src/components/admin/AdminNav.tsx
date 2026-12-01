"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Автоматичен изход при неактивност е на сървъра (30 мин); тук само презареждаме при връщане към таба
export function AdminNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  const last = useRef(Date.now());
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible" && Date.now() - last.current > 30 * 60_000) window.location.reload();
      last.current = Date.now();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  return (
    <nav aria-label="Админ навигация" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 md:block md:space-y-0.5 md:pb-6">
      {items.map((i) => {
        const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
            className={`block whitespace-nowrap rounded-soft px-3 py-2 text-sm ${active ? "bg-white font-medium text-wine shadow-sm" : "text-ink-soft hover:bg-white/60"}`}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
