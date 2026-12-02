"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/lib/cart-store";
import { track } from "@/lib/analytics/client";
import { linesSubtotal } from "@/lib/pricing";
import { useSelectedOffer, useStore } from "./StoreProvider";

type Props = { mode?: "cart" | "checkout"; className?: string; label?: string; id?: string; variant?: "primary" | "secondary" };

export function AddToCartButton({ mode = "cart", className = "", label, id, variant = "primary" }: Props) {
  const { offers, products, salesEnabled } = useStore();
  const offer = useSelectedOffer();
  const soldOut = Boolean(products[offer.productId]?.soldOut);
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const unavailable = !salesEnabled || soldOut;

  const onClick = () => {
    if (unavailable || state === "busy") return;
    add(offer.code);
    track.addToCart(offer);
    if (mode === "checkout") {
      setState("busy");
      const lines = useCart.getState().lines;
      track.beginCheckout(
        lines.flatMap((l) => {
          const o = offers.find((x) => x.code === l.code);
          return o ? [{ offer: o, qty: l.qty }] : [];
        }),
        linesSubtotal(lines, offers),
      );
      router.push("/porachka");
      return;
    }
    setState("done");
    setTimeout(() => setState("idle"), 1600);
    setOpen(true);
  };

  const text = unavailable ? (soldOut ? "Временно изчерпано" : "Скоро в продажба") : label ?? (mode === "checkout" ? "Купи сега" : "Добави в количката");

  return (
    <button id={id} type="button" onClick={onClick} disabled={unavailable} aria-busy={state === "busy"} className={`${variant === "secondary" ? "btn-secondary" : "btn-primary"} relative overflow-hidden ${className}`}>
      <span className={`transition-all duration-300 ease-calm ${state === "done" ? "-translate-y-6 opacity-0" : ""}`}>{state === "busy" ? "Зареждане…" : text}</span>
      <span aria-hidden={state !== "done"} className={`absolute inset-0 flex items-center justify-center gap-2 transition-all duration-300 ease-calm ${state === "done" ? "" : "translate-y-6 opacity-0"}`}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m5 12 5 5L20 7" /></svg>
        Добавено
      </span>
    </button>
  );
}
