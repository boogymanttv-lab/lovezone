"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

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
  "/admin/subscribers": "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6",
  "/admin/automations": "M13 2 3 14h9l-1 8 10-12h-9z",
  "/admin/campaigns": "M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14",
  "/admin/api-keys": "M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zM21 2l-9.6 9.6M15.5 7.5l3 3L22 7l-3-3",
  "/admin/audit": "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",
};

export function Icon({ href }: { href: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[href] ?? icons["/admin"]} />
    </svg>
  );
}

// Автоматичен изход при неактивност е на сървъра (30 мин); тук само презареждаме при връщане към таба
function useIdleReload() {
  const last = useRef(Date.now());
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible" && Date.now() - last.current > 30 * 60_000) window.location.reload();
      last.current = Date.now();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
}

const isActive = (path: string, href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

// Компютър: странично меню с карта за всяка група
export function AdminNav({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  useIdleReload();
  return (
    <nav aria-label="Админ навигация" className="hidden space-y-3 px-3 pb-4 md:block [&_section]:min-w-0">
      {groups.map((g, gi) => (
        <section key={gi} className="rounded-soft border border-cream-line bg-cream-deep p-1.5">
          {g.title && <h2 className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-mute">{g.title}</h2>}
          <div className="space-y-0.5">
            {g.items.map((i) => {
              const active = isActive(path, i.href);
              return (
                <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
                  className={`flex min-w-0 items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] leading-tight transition-colors ${active ? "bg-wine font-semibold text-white" : "text-ink-soft hover:bg-white/5 hover:text-ink"}`}>
                  <Icon href={i.href} />
                  <span className="min-w-0 break-words">{i.label}</span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </nav>
  );
}

// Телефон: долна лента с основните раздели + лист „Още“ с всичко останало
const MAIN = ["/admin", "/admin/orders", "/admin/products", "/admin/messages"];

export function AdminMobileBar({ groups, name, role, logoutAction }: { groups: NavGroup[]; name: string; role: string; logoutAction: () => void | Promise<void> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useIdleReload();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  const all = groups.flatMap((g) => g.items);
  const main = MAIN.map((h) => all.find((i) => i.href === h)).filter((i): i is { href: string; label: string } => !!i);
  const moreActive = !main.some((i) => isActive(path, i.href));
  const tab = "flex min-w-0 flex-1 flex-col items-center gap-1 px-1 pb-2 pt-2.5 text-[10.5px] font-medium leading-none transition-colors";
  return (
    <div className="md:hidden">
      <nav aria-label="Админ навигация" className="pb-safe fixed inset-x-0 bottom-0 z-40 flex border-t border-cream-line bg-black/95 backdrop-blur">
        {main.map((i) => {
          const active = isActive(path, i.href);
          return (
            <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined} className={`${tab} ${active ? "text-[#e0598c]" : "text-ink-mute"}`}>
              <Icon href={i.href} />
              <span className="max-w-full truncate">{i.label === "Продукти и пакети" ? "Продукти" : i.label}</span>
            </Link>
          );
        })}
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className={`${tab} ${open || moreActive ? "text-[#e0598c]" : "text-ink-mute"}`}>
          <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
          <span>Още</span>
        </button>
      </nav>
      {open && (
        <div className="fixed inset-0 z-30 overflow-y-auto bg-black/95 px-4 pb-28 pt-20 backdrop-blur" role="dialog" aria-modal="true" aria-label="Всички раздели">
          <div className="mb-5 flex items-center justify-between rounded-soft border border-cream-line bg-cream-deep px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{name}</p>
              <p className="text-xs text-ink-mute">{role}</p>
            </div>
            <Link href="/admin/account" className="btn-ghost h-9 px-4 text-xs">Профил</Link>
          </div>
          {groups.map((g, gi) => (
            <section key={gi} className="mb-5">
              {g.title && <h2 className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-mute">{g.title}</h2>}
              <div className="grid grid-cols-2 gap-2">
                {g.items.map((i) => {
                  const active = isActive(path, i.href);
                  return (
                    <Link key={i.href} href={i.href} className={`flex items-center gap-2 rounded-soft border px-3 py-3.5 text-[12.5px] font-medium leading-tight ${active ? "border-wine bg-wine/25 text-white" : "border-cream-line bg-cream-deep text-ink-soft"}`}>
                      <span className={active ? "text-[#f0a3c0]" : "text-gold"}><Icon href={i.href} /></span>
                      <span className="min-w-0 break-words">{i.label}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
          <form action={logoutAction}><button className="btn-ghost h-11 w-full text-sm">Изход</button></form>
        </div>
      )}
    </div>
  );
}
