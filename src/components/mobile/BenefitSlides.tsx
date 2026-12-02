import { FitImage } from "@/components/shared/FitImage";
import Image from "next/image";
import type { Content } from "@/lib/types";

// Мобилно: хоризонтални слайдове с кратки изречения — четат се с една ръка.
export function BenefitSlides({ benefits }: { benefits: Content["benefits"] }) {
  if (!benefits.length) return null;
  return (
    <section aria-labelledby="zashto-m" className="pt-16 md:hidden">
      <div className="px-5">
        <p className="eyebrow">Защо LoveZone</p>
        <h2 id="zashto-m" className="mt-3 text-[2rem] leading-[1.08]">Не поредната игра с карти</h2>
      </div>
      <div className="no-scrollbar mt-7 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2">
        {benefits.map((b, i) => (
          <article key={b.title} className="w-[82%] shrink-0 snap-start">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-cream-deep">
              <FitImage src={b.image} alt={b.alt} sizes="82vw" />
              <span className="absolute left-3 top-3 bg-cream px-2 py-1 font-serif text-sm italic">0{i + 1}</span>
            </div>
            <p className="eyebrow mt-4">{b.eyebrow}</p>
            <h3 className="mt-2 text-[1.45rem] leading-tight">{b.title}</h3>
            <p className="mt-2 text-[14px] leading-6 text-ink-soft">{b.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
