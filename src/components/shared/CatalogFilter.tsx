"use client";
import { useEffect, useMemo, useState } from "react";
import { lockBodyScroll } from "@/lib/use-lock-scroll";

export type FilterCategory = { id: string; name: string; parentId: string | null; count: number };
export type FilterItem = { id: string; categoryId: string | null; node: React.ReactNode };

// Филтър по категории с отметки. На компютър е вляво, на телефон се отваря с бутон „Филтри“.
// Празен избор = всички продукти. Родителска категория включва и подкатегориите си.
export function CatalogFilter({ items, categories, descendants, initial = [], empty }: {
  items: FilterItem[];
  categories: FilterCategory[];
  descendants: Record<string, string[]>;
  initial?: string[];
  empty: React.ReactNode;
}) {
  const [picked, setPicked] = useState<string[]>(initial);
  const [open, setOpen] = useState(false);

  const allowed = useMemo(() => new Set(picked.flatMap((id) => descendants[id] ?? [id])), [picked, descendants]);
  const shown = picked.length ? items.filter((i) => i.categoryId && allowed.has(i.categoryId)) : items;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const unlock = lockBodyScroll();
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
    };
  }, [open]);

  const tops = categories.filter((c) => !c.parentId || !categories.some((p) => p.id === c.parentId));
  const box = (c: FilterCategory, sub = false) => {
    const covered = !picked.includes(c.id) && c.parentId !== null && picked.includes(c.parentId); // включена чрез родителя
    return (
      <label key={c.id} className={`flex cursor-pointer items-center gap-3 rounded-soft px-3 py-2.5 text-[14px] transition-colors hover:bg-white/5 ${sub ? "ml-5" : ""} ${picked.includes(c.id) || covered ? "text-ink" : "text-ink-soft"}`}>
        <input type="checkbox" className="peer sr-only" checked={picked.includes(c.id) || covered} onChange={() => toggle(c.id)} disabled={covered} />
        <span aria-hidden className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border border-ink/30 transition-colors peer-checked:border-wine peer-checked:bg-wine peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-wine [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5L20 7" /></svg>
        </span>
        <span className="flex-1">{c.name}</span>
        <span className="text-xs tabular-nums text-ink-mute">{c.count}</span>
      </label>
    );
  };

  const list = (
    <div className="space-y-0.5">
      {tops.map((t) => (
        <div key={t.id}>
          {box(t)}
          {categories.filter((c) => c.parentId === t.id).map((s) => box(s, true))}
        </div>
      ))}
    </div>
  );

  const clear = picked.length > 0 && (
    <button type="button" onClick={() => setPicked([])} className="text-xs text-ink-mute underline underline-offset-4 hover:text-wine">Изчисти</button>
  );

  const grid = shown.length ? (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
      {shown.map((i) => <li key={i.id}>{i.node}</li>)}
    </ul>
  ) : (
    <div>
      <p className="max-w-xl font-serif text-[1.4rem] italic leading-snug">Няма продукти в избраните категории.</p>
      <button type="button" onClick={() => setPicked([])} className="btn-ghost mt-6 h-11 px-6 text-sm">Покажи всички</button>
    </div>
  );

  if (!categories.length) return <div className="shell mt-6 md:mt-10">{items.length ? grid : empty}</div>;

  return (
    <div className="shell mt-6 md:mt-10 md:grid md:grid-cols-[230px_minmax(0,1fr)] md:gap-10">
      {/* Компютър: филтър вляво */}
      <aside aria-label="Филтър по категории" className="hidden md:block">
        <div className="sticky top-[96px] rounded-soft border border-cream-line bg-cream-deep/60 p-3">
          <div className="flex items-center justify-between px-3 pb-2 pt-1">
            <p className="eyebrow">Категории</p>
            {clear}
          </div>
          {list}
        </div>
      </aside>

      <div>
        {/* Телефон: бутон „Филтри“ */}
        <div className="mb-4 flex items-center justify-between gap-3 md:hidden">
          <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="btn-ghost h-10 gap-2 px-4 text-[13px]">
            <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
            Филтри{picked.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-wine px-1 text-[11px] font-semibold text-[#04121f]">{picked.length}</span>}
          </button>
          <span className="text-[13px] text-ink-mute" aria-live="polite">{shown.length} {shown.length === 1 ? "продукт" : "продукта"}</span>
        </div>
        {grid}
      </div>

      {open && (
        <div className="fixed inset-0 z-[70] md:hidden" role="dialog" aria-modal="true" aria-label="Филтри">
          <button type="button" aria-label="Затвори" className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-[24px] border-t border-wine/40 bg-cream p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-20px_60px_-10px_rgba(40,190,255,.45)]">
            <div className="flex items-center justify-between px-2 pb-2">
              <p className="font-serif text-xl">Категории</p>
              {clear}
            </div>
            {list}
            <button type="button" onClick={() => setOpen(false)} className="btn-primary mt-4 h-12 w-full text-[15px]">Покажи {shown.length} {shown.length === 1 ? "продукт" : "продукта"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
