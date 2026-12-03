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
      className="relative -mr-2 inline-flex h-11 w-11 items-center justify-center text-wine transition-colors hover:text-[#d03c74]"
      aria-label={`Количка, ${count} продукта`}
    >
      <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M1.5 3.25A.75.75 0 0 1 2.25 2.5h1.6c.6 0 1.1.4 1.25 1l.33 1.5h14.32c.72 0 1.24.69 1.05 1.38l-1.7 6.2a1.6 1.6 0 0 1-1.54 1.17H8.1l.33 1.5h9.32a.75.75 0 0 1 0 1.5H8.2c-.6 0-1.1-.42-1.24-1L4.12 4H2.25a.75.75 0 0 1-.75-.75Z" />
        <circle cx="9" cy="19.5" r="1.75" />
        <circle cx="17.25" cy="19.5" r="1.75" />
      </svg>
      {count > 0 && (
        <span
          key={bump}
          className="absolute right-0.5 top-1 flex h-[18px] min-w-[18px] animate-pop items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-[#04161c]"
        >
          {count}
        </span>
      )}
    </button>
  );
}
