"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export type NavGroup = { title?: string; items: { href: string; label: string }[] };

// Малки линейни икони (24×24)
const icons: Record<string, string> = {
  "/admin": "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  "/admin/orders": "M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0",
  "/admin/categories": "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  "/admin/products": "M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8",
  "/admin/promotions": "M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8zM7 7h.01",
  "/admin/messages": "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6",
  "/admin/reviews": "m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z",
  "/admin/content": "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8",
  "/admin/blog": "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  "/admin/seo": "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  "/admin/settings": "M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6",
  "/admin/integrations": "M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4",
  "/admin/users": "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  "/admin/audit": "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",
};

function Icon({ href }: { href: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[href] ?? icons["/admin"]} />
    </svg>
  );
}

// Автоматичен изход при неактивност е на сървъра (30 мин); тук само презареждаме при връщане към таба
export function AdminNav({ groups }: { groups: NavGroup[] }) {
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
  const isActive = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const link = (i: { href: string; label: string }) => {
    const active = isActive(i.href);
    return (
      <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
        className={`flex min-w-0 items-center gap-2.5 rounded-soft px-3 py-2.5 text-[13px] leading-tight max-md:whitespace-nowrap transition-colors ${active ? "bg-wine font-medium text-cream" : "text-ink-soft hover:bg-cream-deep hover:text-ink"}`}>
        <Icon href={i.href} />
        <span className="min-w-0 break-words">{i.label}</span>
      </Link>
    );
  };
  return (
    <nav aria-label="Админ навигация">
      {/* Телефон: една лента с разделители */}
      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto px-3 pb-3 md:hidden">
        {groups.flatMap((g, gi) => [
          gi > 0 ? <span key={`d${gi}`} aria-hidden className="mx-1 h-6 w-px shrink-0 bg-cream-line" /> : null,
          ...g.items.map(link),
        ])}
      </div>
      {/* Компютър: карта за всяка група */}
      <div className="hidden space-y-3 px-3 pb-4 md:block [&_section]:min-w-0">
        {groups.map((g, gi) => (
          <section key={gi} className="rounded-soft border border-cream-line bg-white p-1.5 shadow-[0_1px_0_rgba(0,0,0,.02)]">
            {g.title && <h2 className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-mute">{g.title}</h2>}
            <div className="space-y-0.5">{g.items.map(link)}</div>
          </section>
        ))}
      </div>
    </nav>
  );
}
