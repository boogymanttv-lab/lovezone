"use client";
import { useState } from "react";
import { Field } from "@/components/checkout/Choice";

export function ReviewForm({ token, firstName }: { token: string; firstName: string }) {
  const [rating, setRating] = useState(5);
  const [f, setF] = useState({ author: firstName, city: "", title: "", body: "", website: "" });
  const [permission, setPermission] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setState("sending");
    const r = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, rating, permission, ...f }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) return setState("done");
    setError(d.error || "Възникна грешка. Опитайте отново.");
    setState("idle");
  }

  if (state === "done") return <p className="neon-panel p-6 text-center text-lg">Благодарим ви! Отзивът ви е получен и ще се появи след преглед.</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm text-ink-soft">Оценка</legend>
        <div className="flex gap-1" role="radiogroup" aria-label="Оценка">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} от 5`} onClick={() => setRating(n)} className={`text-4xl leading-none ${n <= rating ? "text-gold" : "text-ink-mute/40"}`}>★</button>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Как да се подпишем"><input className="field" value={f.author} onChange={set("author")} maxLength={60} required /></Field>
        <Field label="Град (по желание)"><input className="field" value={f.city} onChange={set("city")} maxLength={60} /></Field>
      </div>
      <Field label="Заглавие"><input className="field" value={f.title} onChange={set("title")} maxLength={120} required /></Field>
      <Field label="Вашият отзив"><textarea className="field min-h-[130px]" value={f.body} onChange={set("body")} maxLength={2000} required /></Field>
      <input tabIndex={-1} autoComplete="off" className="hidden" value={f.website} onChange={set("website")} aria-hidden />
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" checked={permission} onChange={(e) => setPermission(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-wine" required />
        <span>Разрешавам отзивът ми да бъде публикуван на сайта с посоченото име.</span>
      </label>
      {error && <p className="text-sm text-wine" role="alert">{error}</p>}
      <button disabled={state === "sending"} className="btn-primary h-14 w-full text-base">{state === "sending" ? "Изпращане…" : "Изпрати отзива"}</button>
    </form>
  );
}
