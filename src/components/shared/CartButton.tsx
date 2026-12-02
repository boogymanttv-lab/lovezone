"use client";
import { useEffect, useState } from "react";
import { cartCount, useCart } from "@/lib/cart-store";

export function CartButton() {
  const lines = useCart((s) => s.lines);
  const bump = useCart((s) => s.bump);
  const setOpen = useCart((s) => s.setOpen);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const count = mounted ? cartCount(lines) : 0;

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="relative -mr-2 inline-flex h-11 w-11 items-center justify-center text-ink hover:text-wine"
      aria-label={`Количка, ${count} продукта`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
        <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z" />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
      </svg>
      {count > 0 && (
        <span
          key={bump}
          className="absolute right-0.5 top-1 flex h-[18px] min-w-[18px] animate-pop items-center justify-center rounded-full bg-wine px-1 text-[10px] shadow-[0_0_12px_rgba(40,190,255,.9)] font-semibold text-snow"
        >
          {count}
        </span>
      )}
    </button>
  );
}
