"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { lockBodyScroll } from "@/lib/use-lock-scroll";
import { useCart } from "@/lib/cart-store";

type Icon = "home" | "box" | "pen" | "grid";
const paths: Record<Icon, string> = {
  home: "M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10",
  box: "M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8",
  pen: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
};
const I = ({ k }: { k: Icon }) => (
  <svg aria-hidden viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[k]} />
  </svg>
);

const tabs: { href: string; label: string; icon: Icon; also?: string[] }[] = [
  { href: "/", label: "Начало", icon: "home" },
  { href: "/magazin", label: "Продукти", icon: "box", also: ["/produkt", "/kategoria"] },
  { href: "/blog", label: "Блог", icon: "pen" },
];

// Плочки в панела „Меню“ (само страниците, които не са в долната лента)
const more: { href: string; title: string; text: string }[] = [
  { href: "/kak-raboti", title: "Как работи", text: "Правилата накратко" },
  { href: "/otzivi", title: "Отзиви", text: "Какво казват двойките" },
  { href: "/dostavka-i-plashtane", title: "Доставка", text: "Срокове и плащане" },
  { href: "/prosledi-porachka", title: "Проследи", text: "Къде е пратката" },
  { href: "/faq", title: "Въпроси", text: "Бързи отговори" },
  { href: "/kontakti", title: "Контакти", text: "Пишете ни" },
];

// Долна лента за телефон. „Меню“ отваря панел, който излиза отдолу (не е списък на цял екран).
export function BottomNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const cartOpen = useCart((s) => s.open);
  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const unlock = lockBodyScroll();
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
    };
  }, [open]);

  const active = (href: string, also: string[] = []) => (href === "/" ? path === "/" : [href, ...also].some((h) => path.startsWith(h)));
  const inMore = more.some((m) => path.startsWith(m.href));
  const cls = (on: boolean) => `flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${on ? "text-wine" : "text-ink-soft"}`;

  return (
    <>
      <nav
        aria-label="Навигация"
        className={`fixed inset-x-0 bottom-0 z-50 border-t border-cream-line bg-cream/80 pb-safe backdrop-blur-xl shadow-[0_-8px_30px_-12px_rgba(40,190,255,.4)] md:hidden ${cartOpen ? "invisible" : ""}`}
      >
        <div className="flex h-[58px]">
          {tabs.map((t) => (
            <Link key={t.href} href={t.href} aria-current={active(t.href, t.also) ? "page" : undefined} className={cls(active(t.href, t.also))}>
              <I k={t.icon} />
              {t.label}
            </Link>
          ))}
          <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} className={cls(inMore || open)}>
            <I k="grid" />
            Меню
          </button>
        </div>
      </nav>

      {mounted &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label="Меню" hidden={!open} className="fixed inset-0 z-[72] md:hidden">
            <button type="button" aria-label="Затвори менюто" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/60" />
            <div className="absolute inset-x-0 bottom-0 max-h-[85vh] animate-rise overflow-y-auto rounded-t-[18px] bg-cream px-4 pb-safe pt-3">
              <span aria-hidden className="mx-auto mb-4 block h-1 w-10 rounded-full bg-cream-line" />
              <div className="grid grid-cols-2 gap-3">
                {more.map((m) => (
                  <Link key={m.href} href={m.href} onClick={() => setOpen(false)} className="rounded-soft border border-cream-line bg-cream-deep p-4 active:bg-cream-deep">
                    <span className="block font-serif text-[1.15rem] leading-tight">{m.title}</span>
                    <span className="mt-1 block text-[12px] leading-4 text-ink-mute">{m.text}</span>
                  </Link>
                ))}
              </div>
              <Link href="/#paketi" onClick={() => setOpen(false)} className="btn-primary mb-4 mt-4 h-12 w-full text-[15px]">
                Поръчай LoveZone
              </Link>
              <button type="button" onClick={() => setOpen(false)} className="mb-4 block w-full py-2 text-center text-sm text-ink-soft">
                Затвори
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
