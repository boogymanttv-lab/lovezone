"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { readConsent, saveConsent } from "@/lib/analytics/client";

const OPEN_EVENT = "lz:open-cookie-settings";

export function CookieSettingsLink({ className = "hover:text-ink" }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Настройки на бисквитките
    </button>
  );
}

// Без предварително отметнати незадължителни категории. Изборът е с еднаква тежест (Приемам / Отказвам).
export function CookieBanner({ version }: { version: string }) {
  const [visible, setVisible] = useState(false);
  const [details, setDetails] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const c = readConsent(version);
    if (!c) setVisible(true);
    else {
      setAnalytics(c.analytics);
      setMarketing(c.marketing);
    }
    const open = () => {
      const cur = readConsent(version);
      setAnalytics(Boolean(cur?.analytics));
      setMarketing(Boolean(cur?.marketing));
      setDetails(true);
      setVisible(true);
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, [version]);

  const save = (a: boolean, m: boolean) => {
    saveConsent(a, m, version);
    setVisible(false);
    setDetails(false);
  };

  if (!visible) return null;

  return (
    <div role="dialog" aria-modal="false" aria-labelledby="cookie-h" className="fixed inset-x-3 bottom-[calc(70px+env(safe-area-inset-bottom))] z-[70] animate-fade md:inset-x-auto md:bottom-6 md:left-6 md:w-[440px]">
      <div className="rounded-soft border border-cream-line bg-cream p-5 shadow-[0_18px_50px_-20px_rgba(26,24,23,.35)]">
        <p id="cookie-h" className="font-serif text-xl">Бисквитки</p>
        <p className="mt-2 text-[13px] leading-5 text-ink-soft">
          Необходимите бисквитки поддържат количката и поръчката. С ваше съгласие използваме и аналитични и рекламни.{" "}
          <Link href="/politika-za-biskvitki" className="link">Политика за бисквитки</Link>.
        </p>

        {details && (
          <div className="mt-4 space-y-3 border-t border-cream-line pt-4 text-[13px]">
            <label className="flex items-start gap-3 opacity-70">
              <input type="checkbox" checked disabled className="mt-0.5 h-4 w-4 accent-wine" />
              <span><b className="font-medium">Необходими</b> — количка, поръчка, сигурност. Винаги активни.</span>
            </label>
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="mt-0.5 h-4 w-4 accent-wine" />
              <span><b className="font-medium">Аналитични</b> — Google Analytics 4 — статистика за посещенията и покупките.</span>
            </label>
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 h-4 w-4 accent-wine" />
              <span><b className="font-medium">Рекламни</b> — Google Ads (измерване на реклами) и Meta Pixel / Conversions API.</span>
            </label>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => save(false, false)} className="btn-ghost h-11 text-[13px]">Отказвам незадължителните</button>
          <button type="button" onClick={() => save(true, true)} className="btn-primary h-11 text-[13px]">Приемам всички</button>
          {details ? (
            <button type="button" onClick={() => save(analytics, marketing)} className="btn-ghost col-span-2 h-11 text-[13px]">Запази избора</button>
          ) : (
            <button type="button" onClick={() => setDetails(true)} className="col-span-2 h-9 text-[12px] text-ink-mute underline underline-offset-4">Настройки</button>
          )}
        </div>
      </div>
    </div>
  );
}
