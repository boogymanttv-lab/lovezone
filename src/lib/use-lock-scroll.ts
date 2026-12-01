"use client";
import { useEffect } from "react";

// Общ брояч: скролът се връща винаги, дори при смяна на страница докато панелът е отворен
let locks = 0;
export function lockBodyScroll() {
  locks++;
  document.body.style.overflow = "hidden";
  return () => {
    locks = Math.max(0, locks - 1);
    if (locks === 0) document.body.style.removeProperty("overflow");
  };
}

export function useLockScroll(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    return lockBodyScroll();
  }, [locked]);
}

export function useEscape(active: boolean, fn: () => void) {
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && fn();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [active, fn]);
}
