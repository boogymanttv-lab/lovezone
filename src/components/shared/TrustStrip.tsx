export function TrustStrip({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="mt-8 border-y border-cream-line md:mt-12">
      <ul className="shell no-scrollbar flex gap-8 overflow-x-auto py-3 text-[13px] text-ink-soft md:justify-between md:gap-0 md:py-3.5">
        {items.map((t, i) => (
          <li key={t} className="flex shrink-0 items-center gap-8 whitespace-nowrap">
            {i > 0 && <span aria-hidden className="hidden h-1 w-1 rotate-45 bg-gold md:block" />}
            <span className="font-serif text-[16px] italic text-ink">{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
