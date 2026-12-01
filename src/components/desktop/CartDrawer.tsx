"use client";
import { useCallback } from "react";
import { useCart } from "@/lib/cart-store";
import { useEscape, useLockScroll } from "@/lib/use-lock-scroll";
import { CartContents } from "../shared/CartContents";

// Десктоп количка: страничен slide-over панел.
export function CartDrawer() {
  const open = useCart((s) => s.open);
  const setOpen = useCart((s) => s.setOpen);
  const close = useCallback(() => setOpen(false), [setOpen]);
  useLockScroll(open);
  useEscape(open, close);

  return (
    <div className={`fixed inset-0 z-[60] hidden md:block ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <button
        type="button"
        tabIndex={open ? 0 : -1}
        aria-label="Затвори"
        className={`absolute inset-0 bg-ink/30 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={close}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Количка"
        className={`absolute right-0 top-0 flex h-full w-[440px] flex-col border-l border-cream-line bg-cream transition-transform duration-[400ms] ease-calm ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between px-7 pb-4 pt-6">
          <p className="font-serif text-3xl">Количка</p>
          <button type="button" tabIndex={open ? 0 : -1} onClick={close} className="h-11 w-11 text-3xl leading-none text-ink-soft hover:text-ink" aria-label="Затвори количката">×</button>
        </div>
        <div className="mx-7 mb-4 h-px bg-gold/60" />
        {open && <CartContents onClose={close} />}
      </aside>
    </div>
  );
}
