"use client";
import { useCallback, useRef } from "react";
import { useCart } from "@/lib/cart-store";
import { useEscape, useLockScroll } from "@/lib/use-lock-scroll";
import { CartContents } from "../shared/CartContents";

// Мобилна количка: плъзгащо се чекмедже отдолу. Затваря се с плъзгане надолу.
export function BottomSheetCart() {
  const open = useCart((s) => s.open);
  const setOpen = useCart((s) => s.setOpen);
  const close = useCallback(() => setOpen(false), [setOpen]);
  const sheet = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);
  useLockScroll(open);
  useEscape(open, close);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label="Количка">
      <button type="button" aria-label="Затвори" className="absolute inset-0 animate-fade bg-black/65 backdrop-blur-[3px]" onClick={close} />
      <div
        ref={sheet}
        className="absolute inset-x-0 bottom-0 flex max-h-[88vh] animate-rise flex-col rounded-t-[28px] transition-transform glass border-b-0"
        onTouchStart={(e) => (startY.current = e.touches[0].clientY)}
        onTouchMove={(e) => {
          if (startY.current === null || !sheet.current) return;
          const dy = Math.max(0, e.touches[0].clientY - startY.current);
          sheet.current.style.transform = `translateY(${dy}px)`;
        }}
        onTouchEnd={(e) => {
          if (startY.current === null || !sheet.current) return;
          const dy = e.changedTouches[0].clientY - startY.current;
          sheet.current.style.transform = "";
          startY.current = null;
          if (dy > 90) close();
        }}
      >
        <div className="flex justify-center pt-2.5">
          <span className="h-1 w-10 rounded-full bg-gradient-to-r from-wine to-gold shadow-[0_0_10px_rgba(40,190,255,.8)]" />
        </div>
        <div className="flex items-center justify-between px-5 pb-3 pt-2">
          <p className="neon-text font-serif text-2xl font-bold">Вашата количка</p>
          <button type="button" onClick={close} className="flex h-10 w-10 items-center justify-center rounded-full border border-wine/40 text-2xl leading-none text-ink-soft" aria-label="Затвори количката">×</button>
        </div>
        <CartContents onClose={close} />
      </div>
    </div>
  );
}
