"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Field } from "../checkout/Choice";

type Result = { number: string; statusLabel: string; status: string; step: number; awaitingPayment: boolean; carrier: string; waybill: string | null; trackingUrl: string | null };

const steps = ["Приета", "Подготвя се", "Предадена на куриер", "Доставена"];

export function TrackForm() {
  const params = useSearchParams();
  const token = params.get("t") ?? "";
  const [order, setOrder] = useState(params.get("order") ?? "");
  const [contact, setContact] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setRes(null);
    const r = await fetch("/api/tracking", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order, token, contact }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setLoading(false);
    if (r?.ok) setRes(j);
    else setError(j.error ?? "Възникна грешка. Опитайте отново.");
  };

  return (
    <>
      <form onSubmit={submit} className={`grid gap-4 sm:items-end ${token ? "sm:grid-cols-[1fr_auto]" : "sm:grid-cols-[1fr_1fr_auto]"}`}>
        {!token && (
          <Field label="Номер на поръчка">
            <input className="field uppercase" placeholder="LZ-…" value={order} onChange={(e) => setOrder(e.target.value)} required />
          </Field>
        )}
        <Field label="Телефон или имейл">
          <input className="field" autoComplete="tel" value={contact} onChange={(e) => setContact(e.target.value)} required />
        </Field>
        <button className="btn-primary h-field px-7" disabled={loading} aria-busy={loading}>{loading ? "Търсим…" : "Провери"}</button>
      </form>
      {error && <p className="mt-6 border-l-2 border-wine pl-3 text-sm text-wine" role="alert">{error}</p>}
      {res && (
        <div className="mt-12 animate-fade" aria-live="polite">
          <p className="eyebrow">Поръчка {res.number}</p>
          <p className="mt-2 font-serif text-3xl">{res.awaitingPayment ? "Очаква плащане" : res.statusLabel}</p>
          {res.step >= 0 && !res.awaitingPayment && (
            <ol className="mt-10 grid grid-cols-4" aria-label="Етапи на поръчката">
              {steps.map((s, i) => {
                const done = i <= res.step;
                return (
                  <li key={s} className="relative pr-2" aria-current={i === res.step ? "step" : undefined}>
                    <div className={`h-[3px] ${done ? "bg-wine" : "bg-cream-line"}`} />
                    <span className={`mt-3 block h-2.5 w-2.5 rotate-45 ${done ? "bg-wine" : "border border-ink/30"}`} />
                    <span className={`mt-3 block text-[12px] leading-4 sm:text-sm ${done ? "font-medium text-ink" : "text-ink-mute"}`}>{s}{done ? "" : " (предстои)"}</span>
                  </li>
                );
              })}
            </ol>
          )}
          {res.waybill && (
            <p className="mt-10 text-sm">
              Товарителница {res.carrier}: <b>{res.waybill}</b>
              {res.trackingUrl && <> — <a className="link" href={res.trackingUrl} target="_blank" rel="noopener">проследи при куриера</a></>}
            </p>
          )}
        </div>
      )}
    </>
  );
}
