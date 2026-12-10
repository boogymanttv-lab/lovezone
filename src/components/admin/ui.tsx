import Link from "next/link";
import { CellLabels } from "./CellLabels";

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 md:mb-8 md:gap-4">
      <div>
        <h1 className="font-serif text-2xl font-bold leading-tight md:text-4xl md:leading-none">{title}</h1>
        {sub && <p className="mt-2 text-sm text-ink-mute">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className = "", actions }: { title?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={`rounded-soft border border-cream-line bg-cream-deep p-4 md:p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink-soft">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

const tones = {
  gray: "bg-cream-deep text-ink-soft",
  wine: "bg-wine/25 text-[#f0a3c0]",
  gold: "bg-gold/15 text-gold",
  green: "bg-[#12301c] text-[#6fdc8c]",
  red: "bg-[#3a1620] text-[#ff8a9a]",
  ink: "bg-ink text-cream",
};

export function Badge({ children, tone = "gray" }: { children: React.ReactNode; tone?: keyof typeof tones }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${tones[tone]}`}>{children}</span>;
}

export function StatusPill({ ok, on = "Работи", off = "Не работи" }: { ok: boolean; on?: string; off?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${ok ? "bg-[#12301c] text-[#6fdc8c]" : "bg-[#3a1620] text-[#ff8a9a]"}`}>
      <span aria-hidden className={`h-2 w-2 rounded-full ${ok ? "bg-[#2FA24A]" : "bg-[#D93636]"}`} />
      {ok ? on : off}
    </span>
  );
}

export const statusTone = (s: string): keyof typeof tones =>
  ({ new: "wine", confirmed: "gold", processing: "gold", shipped: "ink", delivered: "green", cancelled: "red", returned: "red", refunded: "gray",
     pending: "gold", paid: "green", failed: "red", cash_on_delivery: "gray", collected: "green", partially_refunded: "gold" } as Record<string, keyof typeof tones>)[s] ?? "gray";

export function Flash({ ok, err }: { ok?: string; err?: string }) {
  if (!ok && !err) return null;
  return (
    <p role={err ? "alert" : "status"} className={`mb-6 rounded-soft border-l-2 px-4 py-3 text-sm ${err ? "border-wine bg-wine/20 text-[#f0a3c0]" : "border-[#2FA24A] bg-[#12301c] text-[#6fdc8c]"}`}>
      {err ?? ok}
    </p>
  );
}

export function Btn({ children, variant = "primary", className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" }) {
  const v = variant === "primary" ? "btn-primary" : variant === "danger" ? "btn border border-wine text-[#f0a3c0] hover:bg-wine/20" : "btn-ghost";
  return <button {...p} className={`${v} h-10 px-4 text-sm ${className}`}>{children}</button>;
}

export function LinkBtn({ href, children, variant = "ghost" }: { href: string; children: React.ReactNode; variant?: "primary" | "ghost" }) {
  return <Link href={href} className={`${variant === "primary" ? "btn-primary" : "btn-ghost"} h-10 px-4 text-sm`}>{children}</Link>;
}

export function Input({ label, hint, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink-soft">{label}</span>
      <input {...p} className={`h-10 w-full rounded-soft border border-cream-line bg-cream px-3 text-sm focus:border-wine focus:outline-none ${p.className ?? ""}`} />
      {hint && <span className="mt-1 block text-[11px] text-ink-mute">{hint}</span>}
    </label>
  );
}

export function Textarea({ label, hint, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink-soft">{label}</span>
      <textarea {...p} className={`w-full rounded-soft border border-cream-line bg-cream px-3 py-2 text-sm leading-6 focus:border-wine focus:outline-none ${p.className ?? ""}`} />
      {hint && <span className="mt-1 block text-[11px] text-ink-mute">{hint}</span>}
    </label>
  );
}

export function Select({ label, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink-soft">{label}</span>
      <select {...p} className="h-10 w-full rounded-soft border border-cream-line bg-cream px-3 text-sm focus:border-wine focus:outline-none">{children}</select>
    </label>
  );
}

export function Check({ label, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" {...p} className="h-4 w-4 accent-wine" />
      {label}
    </label>
  );
}

export function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: boolean }) {
  return (
    <div className="lz-table overflow-x-auto rounded-soft border border-cream-line bg-cream-deep">
      <CellLabels head={head} />
      <table className="w-full text-left text-sm">
        <thead className="border-b border-cream-line bg-cream text-[11px] uppercase tracking-[0.1em] text-ink-mute">
          <tr>{head.map((h) => <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-cream-line">{children}</tbody>
      </table>
      {empty && <p className="px-4 py-10 text-center text-sm text-ink-mute">Няма записи</p>}
    </div>
  );
}

export const td = "px-4 py-3 align-top";

export const fmtDate = (d: string | Date) =>
  new Date(d).toLocaleString("bg-BG", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });
