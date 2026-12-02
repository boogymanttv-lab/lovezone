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
        className={`absolute inset-0 bg-black/60 backdrop-blur-[3px] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={close}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Количка"
        className={`glass absolute bottom-4 right-4 top-4 flex w-[440px] flex-col overflow-hidden rounded-[28px] transition-transform duration-[400ms] ease-calm ${open ? "translate-x-0" : "translate-x-[calc(100%+2rem)]"}`}
      >
        <div className="flex items-center justify-between px-6 pb-4 pt-6">
          <p className="neon-text font-serif text-3xl font-bold">Количка</p>
          <button type="button" tabIndex={open ? 0 : -1} onClick={close} className="flex h-10 w-10 items-center justify-center rounded-full border border-wine/40 text-2xl leading-none text-ink-soft transition-all hover:border-wine hover:text-ink hover:shadow-[0_0_18px_rgba(40,190,255,.6)]" aria-label="Затвори количката">×</button>
        </div>
        <div className="rule mx-6 mb-4 !w-auto" />
        {open && <CartContents onClose={close} />}
      </aside>
    </div>
  );
}
