"use client";
import { useState } from "react";
import { Field } from "../checkout/Choice";

export function ContactForm({ type }: { type: "contact" | "return" }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", order: "", reason: "", message: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [msg, setMsg] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    setErrors({});
    const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, type }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) {
      setState("ok");
      return;
    }
    setErrors(j.fieldErrors ?? {});
    setMsg(j.error ?? "Възникна грешка. Опитайте отново.");
    setState("error");
  };

  if (state === "ok")
    return (
      <div className="border-l-2 border-gold bg-cream-deep p-6" role="status">
        <p className="font-serif text-2xl">Получихме съобщението ви.</p>
        <p className="mt-2 text-sm text-ink-soft">
          {type === "return" ? "Ще потвърдим заявката за връщане и ще ви изпратим инструкции до 1 работен ден." : "Ще ви отговорим в рамките на работния ден."}
        </p>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Име и фамилия" error={errors.name}>
          <input name="name" className="field" autoComplete="name" value={f.name} onChange={set("name")} />
        </Field>
        <Field label="Имейл" error={errors.email}>
          <input name="email" type="email" inputMode="email" className="field" autoComplete="email" value={f.email} onChange={set("email")} />
        </Field>
        <Field label={type === "return" ? "Телефон" : "Телефон (по желание)"} error={errors.phone}>
          <input name="phone" type="tel" inputMode="tel" className="field" autoComplete="tel" value={f.phone} onChange={set("phone")} />
        </Field>
        <Field label={type === "return" ? "Номер на поръчка" : "Номер на поръчка (ако има)"} error={errors.order}>
          <input name="order" className="field uppercase" placeholder="LZ-…" value={f.order} onChange={set("order")} />
        </Field>
      </div>
      {type === "return" && (
        <Field label="Заявка">
          <select name="reason" className="field" value={f.reason} onChange={set("reason")}>
            <option value="">Изберете…</option>
            <option>Отказ от договора (14 дни)</option>
            <option>Замяна на пакет</option>
            <option>Повреден или непълен продукт</option>
            <option>Друго</option>
          </select>
        </Field>
      )}
      <Field label={type === "return" ? "Подробности" : "Съобщение"} error={errors.message}>
        <textarea name="message" rows={5} className="field h-auto py-3" value={f.message} onChange={set("message")} />
      </Field>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" value={f.website} onChange={set("website")} aria-hidden />
      {state === "error" && <p className="text-sm text-wine" role="alert">{msg}</p>}
      <button type="submit" disabled={state === "sending"} className="btn-primary h-12 w-full px-8 sm:w-auto">
        {state === "sending" ? "Изпращане…" : type === "return" ? "Изпрати заявка за връщане" : "Изпрати съобщение"}
      </button>
    </form>
  );
}
