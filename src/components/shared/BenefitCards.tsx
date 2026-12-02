import { FitImage } from "@/components/shared/FitImage";
import type { Content } from "@/lib/types";

// Предимствата — компактни карти: на мобилно се плъзгат настрани, на десктоп са в 3 колони.
export function BenefitCards({ benefits }: { benefits: Content["benefits"] }) {
  if (!benefits.length) return null;
  return (
    <section aria-labelledby="zashto-h" className="mt-8 md:mt-12">
      <div className="shell">
        <p className="eyebrow">Защо LoveZone</p>
        <h2 id="zashto-h" className="mt-2 text-[1.6rem] leading-tight md:text-display-l">
          Не поредната игра с карти, <span className="neon-text italic">а повод</span> да бъдете заедно
        </h2>
      </div>
      <div className="shell">
        <div className="no-scrollbar -mx-5 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0">
        {benefits.map((b, i) => (
          <article key={b.title} className="neon-card w-[78%] shrink-0 snap-start overflow-hidden md:w-auto">
            <div className="relative aspect-[16/10] bg-cream-deep">
              <FitImage src={b.image} alt={b.alt} sizes="(min-width: 768px) 33vw, 78vw" />
              <span className="absolute left-3 top-3 rounded-full bg-cream/80 px-2.5 py-0.5 font-serif text-sm italic backdrop-blur">0{i + 1}</span>
            </div>
            <div className="p-4 md:p-5">
              <p className="eyebrow">{b.eyebrow}</p>
              <h3 className="mt-1.5 text-[1.15rem] leading-snug md:text-[1.25rem]">{b.title}</h3>
              <p className="mt-1.5 line-clamp-3 text-[14px] leading-6 text-ink-soft">{b.text}</p>
            </div>
          </article>
        ))}
        </div>
      </div>
    </section>
  );
}
