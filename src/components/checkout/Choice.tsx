"use client";

type Option<T extends string> = { value: T; title: string; note?: string; aside?: string };

export function Choice<T extends string>({
  name,
  legend,
  value,
  options,
  onChange,
  cols = 2,
}: {
  name: string;
  legend: string;
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
  cols?: 1 | 2;
}) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className={`grid gap-2.5 ${cols === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
        {options.map((o) => {
          const active = o.value === value;
          return (
            <label
              key={o.value}
              className={`relative flex min-h-[56px] cursor-pointer items-center gap-3 rounded-soft border bg-cream-deep px-4 py-3 transition-all duration-200 ${
                active ? "border-wine shadow-[0_0_0_1px_theme(colors.wine.DEFAULT),0_0_28px_-6px_rgb(40_190_255/.5)]" : "border-cream-line hover:border-ink/30"
              }`}
            >
              <input type="radio" name={name} value={o.value} checked={active} onChange={() => onChange(o.value)} className="sr-only" />
              <span aria-hidden className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border ${active ? "border-wine" : "border-ink/30"}`}>
                <span className={`h-2 w-2 rounded-full bg-wine transition-transform duration-200 ${active ? "scale-100" : "scale-0"}`} />
              </span>
              <span className="flex-1 leading-tight">
                <span className="block text-[15px] font-medium">{o.title}</span>
                {o.note && <span className="mt-0.5 block text-xs text-ink-mute">{o.note}</span>}
              </span>
              {o.aside && <span className="text-sm tabular-nums text-ink-soft">{o.aside}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Field({
  label,
  error,
  children,
  hint,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block">
        <span className="label">{label}</span>
        {children}
      </label>
      {error ? <p className="mt-1.5 text-xs text-wine" role="alert">{error}</p> : hint ? <p className="mt-1.5 text-xs text-ink-mute">{hint}</p> : null}
    </div>
  );
}
