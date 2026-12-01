"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { mainNav } from "@/lib/nav";

// Меню за телефон: бутон + панел на цял екран. Затваря се при избор, Escape или смяна на страницата.
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const path = usePathname();

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Отвори менюто"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(true)}
        className="grid h-10 w-10 place-items-center"
      >
        <span aria-hidden className="relative block h-3 w-5">
          <span className="absolute left-0 top-0 h-px w-5 bg-ink" />
          <span className="absolute left-0 top-1.5 h-px w-5 bg-ink" />
          <span className="absolute left-0 top-3 h-px w-5 bg-ink" />
        </span>
      </button>
      {mounted && createPortal(
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Меню"
        hidden={!open}
        className="fixed inset-0 z-[65] overflow-y-auto bg-cream px-6 pb-10 pt-24"
      >
        <button type="button" aria-label="Затвори менюто" onClick={() => setOpen(false)} className="absolute right-4 top-4 grid h-10 w-10 place-items-center text-2xl leading-none">
          <span aria-hidden>✕</span>
        </button>
        <nav aria-label="Мобилна навигация">
          <ul className="border-t border-ink">
            {mainNav.map((l) => (
              <li key={l.href} className="border-b border-cream-line">
                <Link href={l.href} onClick={() => setOpen(false)} className="flex items-center justify-between py-5 font-serif text-[1.9rem] leading-none">
                  {l.label}
                  <span aria-hidden className="text-lg text-gold">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link href="/#paketi" onClick={() => setOpen(false)} className="btn-primary mt-8 h-14 w-full text-[15px]">
          Поръчай LoveZone
        </Link>
        <p className="mt-6 text-center text-xs text-ink-mute">
          <Link href="/faq" onClick={() => setOpen(false)} className="link">Въпроси</Link> ·{" "}
          <Link href="/kontakti" onClick={() => setOpen(false)} className="link">Контакти</Link>
        </p>
      </div>,
      document.body)}
    </>
  );
}
