"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { CarrierCode } from "@/lib/types";

type Office = { code: string; name: string; city: string; address: string | null; kind: "office" | "apm" };
export type OfficeValue = { code: string; name: string; city: string };

// Търсене в актуалния списък с офиси/автомати (кеширан от API на куриера).
// Ако списъкът не е наличен — ръчно въвеждане (документиран fallback).
export function OfficePicker({
  carrier,
  value,
  onChange,
  error,
}: {
  carrier: CarrierCode;
  value: OfficeValue | null;
  onChange: (v: OfficeValue | null, manual: boolean) => void;
  error?: string;
}) {
  const id = useId();
  const [q, setQ] = useState("");
  const [list, setList] = useState<Office[]>([]);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setAvailable(null);
    setList([]);
    fetch(`/api/shipping/offices?carrier=${carrier}&q=`)
      .then((r) => r.json())
      .then((j) => setAvailable(Boolean(j.available)))
      .catch(() => setAvailable(false));
  }, [carrier]);

  useEffect(() => {
    if (!available || q.trim().length < 2) {
      setList([]);
      return;
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const r = await fetch(`/api/shipping/offices?carrier=${carrier}&q=${encodeURIComponent(q)}`).catch(() => null);
      const j = r ? await r.json().catch(() => ({ offices: [] })) : { offices: [] };
      setList(j.offices ?? []);
      setActive(-1);
      setOpen(true);
    }, 220);
  }, [q, carrier, available]);

  const pick = (o: Office) => {
    onChange({ code: o.code, name: `${o.kind === "apm" ? "Автомат " : ""}${o.name}`, city: o.city }, false);
    setOpen(false);
    setQ("");
  };

  const label = carrier === "econt" ? "Офис или автомат на Еконт" : "Офис или автомат на Спиди";

  if (available === false)
    return (
      <div>
        <label className="block">
          <span className="label">{label}</span>
          <input
            name="officeName"
            className="field"
            value={value?.name ?? ""}
            onChange={(e) => onChange(e.target.value ? { code: "", name: e.target.value, city: "" } : null, true)}
            aria-invalid={Boolean(error)}
            aria-describedby={`${id}-h`}
          />
        </label>
        <p id={`${id}-h`} className={`mt-1.5 text-xs ${error ? "text-wine" : "text-ink-mute"}`}>{error ?? "Напишете града и името/адреса на офиса, напр. „София, Младост 1“."}</p>
      </div>
    );

  if (value?.code)
    return (
      <div>
        <span className="label">{label}</span>
        <div className="flex items-center justify-between gap-3 rounded-soft border border-wine bg-cream-deep px-4 py-3">
          <span className="text-[15px] leading-tight">
            {value.name}
            <span className="block text-xs text-ink-mute">{value.city}</span>
          </span>
          <button type="button" className="text-sm text-wine underline underline-offset-4" onClick={() => onChange(null, false)}>Смени</button>
        </div>
      </div>
    );

  return (
    <div className="relative">
      <label className="block" htmlFor={`${id}-i`}>
        <span className="label">{label}</span>
      </label>
      <input
        id={`${id}-i`}
        name="officeName"
        role="combobox"
        aria-expanded={open && list.length > 0}
        aria-controls={`${id}-l`}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-o${active}` : undefined}
        aria-invalid={Boolean(error)}
        className="field"
        placeholder={available === null ? "Зареждане…" : "Град или адрес, напр. „Пловдив Тракия“"}
        disabled={available === null}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => list.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") (e.preventDefault(), setActive((a) => Math.min(a + 1, list.length - 1)));
          if (e.key === "ArrowUp") (e.preventDefault(), setActive((a) => Math.max(a - 1, 0)));
          if (e.key === "Enter" && active >= 0) (e.preventDefault(), pick(list[active]));
          if (e.key === "Escape") setOpen(false);
        }}
      />
      {error && <p className="mt-1.5 text-xs text-wine" role="alert">{error}</p>}
      {open && q.length >= 2 && (
        <ul id={`${id}-l`} role="listbox" className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-soft border border-cream-line bg-cream-deep shadow-lg">
          {list.length === 0 && <li className="px-4 py-3 text-sm text-ink-mute">Няма намерени офиси</li>}
          {list.map((o, i) => (
            <li
              id={`${id}-o${i}`}
              key={o.code}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => (e.preventDefault(), pick(o))}
              className={`cursor-pointer px-4 py-2.5 text-sm ${i === active ? "bg-cream-deep" : "hover:bg-cream"}`}
            >
              <span className="font-medium">{o.kind === "apm" ? "Автомат · " : ""}{o.name}</span>
              <span className="block text-xs text-ink-mute">{o.city}{o.address ? ` — ${o.address}` : ""}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
