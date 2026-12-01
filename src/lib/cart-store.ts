"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CartLine } from "@/lib/pricing";

// В localStorage се пази САМО съдържанието на количката (код на пакет + количество) — без лични данни.
type CartState = {
  lines: CartLine[];
  selected: string | null;
  open: boolean;
  bump: number;
  select: (code: string) => void;
  add: (code: string, qty?: number) => void;
  setQty: (code: string, qty: number) => void;
  clear: () => void;
  setOpen: (v: boolean) => void;
  prune: (validCodes: string[]) => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      selected: null,
      open: false,
      bump: 0,
      select: (code) => set({ selected: code }),
      add: (code, qty = 1) =>
        set((s) => {
          const existing = s.lines.find((l) => l.code === code);
          const lines = existing
            ? s.lines.map((l) => (l.code === code ? { ...l, qty: Math.min(l.qty + qty, 10) } : l))
            : [...s.lines, { code, qty }];
          return { lines, bump: s.bump + 1 };
        }),
      setQty: (code, qty) =>
        set((s) => ({
          lines: qty <= 0 ? s.lines.filter((l) => l.code !== code) : s.lines.map((l) => (l.code === code ? { ...l, qty: Math.min(qty, 10) } : l)),
        })),
      clear: () => set({ lines: [] }),
      setOpen: (open) => set({ open }),
      prune: (valid) => set((s) => ({ lines: s.lines.filter((l) => valid.includes(l.code)) })),
    }),
    {
      name: "lz-cart-v2",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lines: s.lines, selected: s.selected }),
    },
  ),
);

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0);
