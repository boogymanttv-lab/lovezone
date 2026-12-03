"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { SUB_CONSENT_TEXT } from "@/lib/marketing/consent";

// Форма за абонамент — ползва се във всплъзващия прозорец и във футъра
export function SubscribeForm({ source, compact = false, onDone }: { source: string; compact?: boolean; onDone?: () => void }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "busy") return;
    setError("");
    if (!consent) return setError("Моля, отбележете съгласието, за да се абонирате.");
    setState("busy");
    try {
      const r = await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, consent, source, website }) });
      const d = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) throw new Error(d.error || "Възникна грешка. Опитайте отново.");
      setState("done");
      onDone?.();
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  }

  if (state === "done")
    return (
      <div role="status" className="rounded-[6px] border border-wine/40 bg-wine/10 p-5 text-sm leading-6">
        <p className="font-semibold text-ink">Проверете имейла си</p>
        <p className="mt-1 text-ink-soft">Изпратихме ви писмо — натиснете бутона в него, за да потвърдите абонамента. Личният ви код идва веднага след това. Ако не го виждате, погледнете и в „Спам“.</p>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate>
      <div className={compact ? "flex flex-col gap-3 sm:flex-row" : "flex flex-col gap-3"}>
        <label className="sr-only" htmlFor={`${id}-e`}>Имейл</label>
        <input id={`${id}-e`} type="email" inputMode="email" autoComplete="email" required placeholder="Вашият имейл" value={email} onChange={(e) => setEmail(e.target.value)} className={`field !rounded-full px-5 ${compact ? "sm:flex-1" : ""}`} />
        <input type="text" tabIndex={-1} autoComplete="off" aria-hidden value={website} onChange={(e) => setWebsite(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" />
        <button type="submit" disabled={state === "busy"} aria-busy={state === "busy"} className="btn-primary h-12 shrink-0 px-7 text-[15px]">
          {state === "busy" ? "Изпращане…" : compact ? "Абонирай ме" : "Искам −10% и идеи"}
        </button>
      </div>
      <label className="mt-3 flex cursor-pointer items-start gap-3 text-[12px] leading-5 text-ink-soft">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-wine" />
        <span>
          {SUB_CONSENT_TEXT} <Link href="/poveritelnost" className="underline underline-offset-2 hover:text-wine">Поверителност</Link>
        </span>
      </label>
      {error && <p role="alert" className="mt-3 text-sm text-wine">{error}</p>}
    </form>
  );
}
