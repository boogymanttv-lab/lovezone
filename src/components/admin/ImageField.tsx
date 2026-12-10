"use client";
import { useCallback, useRef, useState } from "react";

type Uploaded = { url: string };

// Качва файл или внася снимка от линк. Връща адреса на нашия сайт (/media/...).
export async function sendImage(input: File | string): Promise<string> {
  const res =
    typeof input === "string"
      ? await fetch("/api/admin/media", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: input }) })
      : await fetch("/api/admin/media", { method: "POST", body: (() => { const f = new FormData(); f.append("file", input); return f; })() });
  const j = (await res.json().catch(() => ({}))) as Partial<Uploaded> & { error?: string };
  if (!res.ok || !j.url) throw new Error(j.error || "Снимката не можа да се качи");
  return j.url;
}

const isExternal = (v: string) => /^https?:\/\//i.test(v.trim()) && !v.includes(typeof window !== "undefined" ? window.location.host : "\0");

// Поле за една снимка: влачене, избор на файл, поставяне на линк или Ctrl+V на копирана снимка.
export function ImageField({ name, label, defaultValue = "", hint, onValue }: { name?: string; label: string; defaultValue?: string; hint?: string; onValue?: (url: string) => void }) {
  const [url, setUrl] = useState(defaultValue);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const apply = useCallback((v: string) => {
    setUrl(v);
    onValue?.(v);
  }, [onValue]);

  const run = useCallback(async (input: File | string) => {
    setBusy(true);
    setErr("");
    try {
      apply(await sendImage(input));
      setDraft("");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [apply]);

  const takeFile = (files: FileList | null | undefined) => {
    const f = files && Array.from(files).find((x) => x.type.startsWith("image/") || /\.svg$/i.test(x.name));
    if (f) void run(f);
    else if (files?.length) setErr("Пуснете снимка (JPG, PNG, WebP, AVIF, SVG)");
  };

  const takeText = (t: string) => {
    const v = t.trim();
    if (!v) return;
    if (isExternal(v)) void run(v);
    else apply(v); // собствен адрес (/media/…, /images/…)
  };

  return (
    <div>
      <span className="mb-1 block text-xs font-medium text-ink-soft">{label}</span>
      {name && <input type="hidden" name={name} value={url} />}
      <div
        tabIndex={0}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (e.dataTransfer.files.length) return takeFile(e.dataTransfer.files);
          const t = e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain");
          if (t) takeText(t);
        }}
        onPaste={(e) => {
          if (e.clipboardData.files.length) { e.preventDefault(); takeFile(e.clipboardData.files); }
        }}
        className={`flex items-center gap-4 rounded-soft border border-dashed p-3 outline-none transition-colors focus:border-wine ${over ? "border-wine bg-wine-light/40" : "border-cream-line bg-cream/40"}`}
      >
        <div className="relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-soft bg-cream-deep text-ink-mute">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="h-full w-full object-contain" onError={() => setErr("Снимката не се зарежда — проверете адреса")} onLoad={() => setErr((e) => (e.startsWith("Снимката не се зарежда") ? "" : e))} />
          ) : (
            <svg aria-hidden viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.5" /><path d="m21 16-5-5-8 8" /></svg>
          )}
          {busy && <span className="absolute inset-0 grid place-items-center bg-black/70 text-[11px] font-medium text-wine">Качване…</span>}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-xs text-ink-soft">
            Пуснете снимка тук, <button type="button" onClick={() => fileRef.current?.click()} className="font-medium text-wine underline">изберете файл</button> или поставете линк
          </p>
          <input
            type="text"
            value={draft}
            placeholder="Поставете линк към снимка (https://…)"
            disabled={busy}
            onChange={(e) => setDraft(e.target.value)}
            onPaste={(e) => {
              const t = e.clipboardData.getData("text");
              if (/^https?:\/\//i.test(t.trim())) { e.preventDefault(); setDraft(t.trim()); takeText(t); }
            }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); takeText(draft); } }}
            onBlur={() => draft && takeText(draft)}
            className="h-9 w-full rounded-soft border border-cream-line bg-cream px-3 text-sm focus:border-wine focus:outline-none"
          />
          {url && (
            <p className="flex items-center gap-3 text-[11px] text-ink-mute">
              <span className="min-w-0 truncate">{url}</span>
              <button type="button" onClick={() => { apply(""); setErr(""); }} className="shrink-0 text-wine underline">Премахни</button>
            </p>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml,.svg" className="hidden" onChange={(e) => { takeFile(e.target.files); e.target.value = ""; }} />
      </div>
      {err && <p role="alert" className="mt-1 text-xs text-[#A11A1A]">{err}</p>}
      {hint && !err && <p className="mt-1 text-[11px] text-ink-mute">{hint}</p>}
    </div>
  );
}

type Item = { src: string; alt: string };

// Галерия: редове със снимка + описание (alt). Записва се в скрито поле по същия формат като преди: „адрес | описание“.
export function GalleryField({ name, label, defaultValue, hint }: { name: string; label: string; defaultValue: Item[]; hint?: string }) {
  const [items, setItems] = useState<Item[]>(defaultValue);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");

  const add = async (inputs: (File | string)[]) => {
    setBusy(true);
    setErr("");
    const added: Item[] = [];
    for (const i of inputs) {
      try {
        added.push({ src: await sendImage(i), alt: "Снимка на LoveZone" });
      } catch (e) {
        setErr((e as Error).message);
      }
    }
    setItems((cur) => [...cur, ...added]);
    setBusy(false);
  };
  const move = (i: number, d: number) => setItems((cur) => { const a = [...cur]; const j = i + d; if (j < 0 || j >= a.length) return cur; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const value = items.filter((i) => i.src).map((i) => `${i.src} | ${i.alt.replace(/[|\n]/g, " ").trim()}`).join("\n");
  const takeLinks = (t: string) => {
    const links = t.split(/\s+/).filter((x) => /^https?:\/\//i.test(x));
    if (links.length) void add(links);
  };

  return (
    <div>
      <span className="mb-1 block text-xs font-medium text-ink-soft">{label}</span>
      <input type="hidden" name={name} value={value} />
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-3 rounded-soft border border-cream-line bg-cream-deep p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.src} alt="" className="h-16 w-16 shrink-0 rounded-soft bg-cream-deep object-contain" />
            <div className="min-w-0 flex-1">
              <input
                type="text"
                value={it.alt}
                placeholder="Описание на снимката (за търсачки и незрящи)"
                onChange={(e) => setItems((cur) => cur.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))}
                className="h-9 w-full rounded-soft border border-cream-line px-3 text-sm focus:border-wine focus:outline-none"
              />
              <p className="mt-1 truncate text-[11px] text-ink-mute">{i === 0 ? "Основна снимка · " : ""}{it.src}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1 text-sm">
              <button type="button" aria-label="Нагоре" disabled={i === 0} onClick={() => move(i, -1)} className="h-8 w-8 rounded-soft border border-cream-line disabled:opacity-30">↑</button>
              <button type="button" aria-label="Надолу" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="h-8 w-8 rounded-soft border border-cream-line disabled:opacity-30">↓</button>
              <button type="button" aria-label="Премахни" onClick={() => setItems((cur) => cur.filter((_, k) => k !== i))} className="h-8 w-8 rounded-soft border border-cream-line text-wine">✕</button>
            </div>
          </li>
        ))}
      </ul>
      <div
        tabIndex={0}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
          if (files.length) void add(files);
          else takeLinks(e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain"));
        }}
        onPaste={(e) => {
          const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
          if (files.length) { e.preventDefault(); void add(files); }
        }}
        className={`mt-2 rounded-soft border border-dashed p-4 text-center outline-none transition-colors focus:border-wine ${over ? "border-wine bg-wine-light/40" : "border-cream-line bg-cream/40"}`}
      >
        <p className="text-xs text-ink-soft">
          {busy ? "Качване…" : <>Пуснете снимки тук, <button type="button" onClick={() => fileRef.current?.click()} className="font-medium text-wine underline">изберете файлове</button> или поставете линк</>}
        </p>
        <input
          type="text"
          value={draft}
          disabled={busy}
          placeholder="Поставете линк към снимка (https://…) и натиснете Enter"
          onChange={(e) => setDraft(e.target.value)}
          onPaste={(e) => {
            const t = e.clipboardData.getData("text");
            if (/^https?:\/\//i.test(t.trim())) { e.preventDefault(); takeLinks(t); setDraft(""); }
          }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); takeLinks(draft); setDraft(""); } }}
          className="mt-3 h-9 w-full max-w-md rounded-soft border border-cream-line bg-cream px-3 text-sm focus:border-wine focus:outline-none"
        />
        <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml,.svg" className="hidden" onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; if (f.length) void add(f); }} />
      </div>
      {err && <p role="alert" className="mt-1 text-xs text-[#A11A1A]">{err}</p>}
      {hint && !err && <p className="mt-1 text-[11px] text-ink-mute">{hint}</p>}
    </div>
  );
}
