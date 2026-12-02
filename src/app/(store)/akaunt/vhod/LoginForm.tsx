"use client";
import { useState } from "react";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setState("sending");
    const r = await fetch("/api/account/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, website }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) return setState("sent");
    setError(d.error || "Възникна грешка. Опитайте отново.");
    setState("idle");
  }

  if (state === "sent") return <p className="neon-panel p-6 text-center">Ако адресът е верен, изпратихме линк за вход. Проверете пощата си (и папка „Спам“). Линкът важи 20 минути.</p>;
  return (
    <form onSubmit={submit} className="space-y-3">
      <input type="email" inputMode="email" autoComplete="email" required placeholder="Вашият имейл" className="field" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Имейл" />
      <input tabIndex={-1} autoComplete="off" className="hidden" value={website} onChange={(e) => setWebsite(e.target.value)} aria-hidden />
      {error && <p className="text-sm text-wine" role="alert">{error}</p>}
      <button disabled={state === "sending"} className="btn-primary h-14 w-full text-base">{state === "sending" ? "Изпращане…" : "Изпрати ми линк"}</button>
    </form>
  );
}
