type Item = { q: string; a: string };

export function Faq({ items, title = "Често задавани въпроси", id = "vaprosi" }: { items: Item[]; title?: string; id?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="shell mt-20 scroll-mt-24 md:mt-32 md:grid md:grid-cols-12 md:gap-10">
      <div className="md:col-span-4">
        <p className="eyebrow">Въпроси</p>
        <h2 id={`${id}-h`} className="mt-3 text-[2rem] leading-[1.08] md:text-display-l">{title}</h2>
      </div>
      <div className="mt-8 border-t border-ink md:col-span-7 md:col-start-6 md:mt-0">
        {items.map((f) => (
          <details key={f.q} className="group border-b border-cream-line">
            <summary className="flex items-center justify-between gap-6 py-5 text-left">
              <h3 className="font-sans text-[16px] font-medium leading-6 md:text-[17px]">{f.q}</h3>
              <span aria-hidden className="lz-plus relative h-3.5 w-3.5 shrink-0 transition-transform duration-300 ease-calm before:absolute before:left-0 before:top-1/2 before:h-px before:w-full before:bg-wine after:absolute after:left-1/2 after:top-0 after:h-full after:w-px after:bg-wine" />
            </summary>
            <p className="pb-6 pr-8 text-[15px] leading-7 text-ink-soft">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
