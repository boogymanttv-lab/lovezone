"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { ClientStore, Offer } from "@/lib/types";
import { useCart } from "@/lib/cart-store";
import { captureAttribution } from "@/lib/analytics/client";

const Ctx = createContext<ClientStore | null>(null);

export function StoreProvider({ value, children }: { value: ClientStore; children: React.ReactNode }) {
  const prune = useCart((s) => s.prune);
  useEffect(() => {
    // Премахва от количката пакети, които вече не са активни
    prune(value.offers.map((o) => o.code));
    captureAttribution();
  }, [prune, value.offers]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore извън StoreProvider");
  return v;
}

export const defaultOffer = (offers: Offer[]) => offers.find((o) => o.badge) ?? offers[0];

export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

export function useSelectedOffer(): Offer {
  const { offers } = useStore();
  const selected = useCart((s) => s.selected);
  const mounted = useMounted();
  const found = mounted && selected ? offers.find((o) => o.code === selected) : null;
  return found ?? defaultOffer(offers);
}

// Редовете в количката, свързани с актуалните пакети (след mount, за да няма hydration разлики)
export function useCartLines() {
  const { offers } = useStore();
  const lines = useCart((s) => s.lines);
  const mounted = useMounted();
  if (!mounted) return [];
  return lines.flatMap((l) => {
    const offer = offers.find((o) => o.code === l.code);
    return offer ? [{ ...l, offer }] : [];
  });
}
