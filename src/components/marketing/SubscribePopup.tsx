"use client";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { readConsent } from "@/lib/analytics/client";
import { lockBodyScroll, useEscape } from "@/lib/use-lock-scroll";
import { SUB_DISCOUNT_PERCENT } from "@/lib/marketing/consent";
import { SubscribeForm } from "./SubscribeForm";

const KEY = "lz_sub";
const OPEN_EVENT = "lz:open-subscribe";

// Връзка (напр. във футъра), която отваря прозореца за абонамент по всяко време
export function OpenSubscribe({ className = "hover:text-ink" }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Абонирай се · −10%
    </button>
  );
}
const SKIP = ["/porachka", "/abonament", "/otpisvane", "/prosledi-porachka"];

type Mark = { s: "dismissed" | "done"; at: number };
const DAY = 24 * 3600 * 1000;
const read = (): Mark | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
};
const write = (s: Mark["s"]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ s, at: Date.now() }));
  } catch {}
};

// Не се показва веднага: чака избор за бисквитките, после ~6 сек. (или опит за напускане на компютър /
// малко скрол на телефон). След затваряне мълчи 14 дни, след абонамент — 180.
export function SubscribePopup({ version }: { version: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const shown = useRef(false);
  const close = useCallback(() => {
    setOpen(false);
    write(done ? "done" : "dismissed");
  }, [done]);
  useEscape(open, close);

  useEffect(() => {
    if (!open) return;
    return lockBodyScroll();
  }, [open]);

  // Ръчно отваряне от връзка във футъра (независимо от таймера и от по-ранно затваряне)
  useEffect(() => {
    const manual = () => {
      shown.current = true;
      setDone(false);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, manual);
    return () => window.removeEventListener(OPEN_EVENT, manual);
  }, []);

  useEffect(() => {
    if (shown.current || SKIP.some((p) => path.startsWith(p))) return;
    const m = read();
    if (m && Date.now() - m.at < (m.s === "done" ? 180 : 14) * DAY) return;

    const desktop = window.matchMedia("(hover: hover) and (min-width: 768px)").matches;
    const started = Date.now();
    let consentSeen: number | null = null;
    const show = () => {
      if (shown.current) return;
      if (!readConsent(version)) return; // първо банерът за бисквитки
      consentSeen ??= Date.now();
      if (Date.now() - consentSeen < 2_000) return; // кратка пауза след избора за бисквитките
      // не върху отворена количка (затворените остават в страницата със aria-hidden или hidden)
      const cartOpen = Array.from(document.querySelectorAll('[role="dialog"][aria-modal="true"]')).some((el) => !el.closest('[aria-hidden="true"],[hidden]'));
      if (cartOpen) return;
      shown.current = true;
      setOpen(true);
    };
    const tick = window.setInterval(() => {
      const age = Date.now() - started;
      if (desktop) {
        if (age > 6_000) show();
      } else {
        const depth = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;
        if ((age > 6_000 && depth > 0.2) || age > 20_000) show();
      }
    }, 1000);
    const leave = (e: MouseEvent) => {
      if (desktop && e.clientY <= 0 && Date.now() - started > 4_000) show();
    };
    document.addEventListener("mouseout", leave);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener("mouseout", leave);
    };
  }, [path, version]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[75] flex items-end justify-center p-3 md:items-center md:p-6" role="dialog" aria-modal="true" aria-labelledby="sub-h">
      <button type="button" aria-label="Затвори" className="absolute inset-0 animate-fade bg-black/70 backdrop-blur-[3px]" onClick={close} />
      <div className="glass relative w-full max-w-[460px] animate-rise rounded-[28px] p-6 pb-7 md:p-9">
        <button type="button" onClick={close} aria-label="Затвори" className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-wine/40 text-2xl leading-none text-ink-soft transition-all hover:border-wine hover:text-ink">×</button>
        <p className="eyebrow">Само за абонати</p>
        <p className="neon-text mt-3 font-serif text-6xl font-bold leading-none">−{SUB_DISCOUNT_PERCENT}%</p>
        <h2 id="sub-h" className="mt-4 text-[1.55rem] leading-tight">за вашата първа вечер</h2>
        <p className="mb-6 mt-3 text-[14px] leading-6 text-ink-soft">
          Абонирайте се и получете личен код за отстъпка. Веднъж седмично — по един въпрос или идея, която да запали разговора. Без спам.
        </p>
        <SubscribeForm source="popup" onDone={() => { setDone(true); write("done"); }} />
        {!done && (
          <button type="button" onClick={close} className="mt-4 block w-full text-center text-[12px] text-ink-mute underline underline-offset-4 hover:text-ink">
            Не, благодаря
          </button>
        )}
      </div>
    </div>
  );
}
