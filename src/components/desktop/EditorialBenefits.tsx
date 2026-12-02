import { FitImage } from "@/components/shared/FitImage";
import Image from "next/image";
import type { Content } from "@/lib/types";

// Десктоп: редакционни редуващи се секции — текст + едра снимка, с много въздух.
export function EditorialBenefits({ benefits }: { benefits: Content["benefits"] }) {
  if (!benefits.length) return null;
  return (
    <section aria-labelledby="zashto-d" className="shell hidden pt-32 md:block">
      <div className="grid grid-cols-12 items-end gap-10">
        <div className="col-span-7">
          <p className="eyebrow">Защо LoveZone</p>
          <h2 id="zashto-d" className="mt-4 text-display-l">
            Не поредната игра с карти, <span className="neon-text italic">а повод</span> да бъдете заедно
          </h2>
        </div>
      </div>
      <div className="mt-20 space-y-32">
        {benefits.map((b, i) => {
          const flip = i % 2 === 1;
          return (
            <article key={b.title} className="grid grid-cols-12 items-center gap-10">
              <div className={`relative col-span-7 aspect-[4/3] overflow-hidden rounded-[22px] bg-cream-deep ${flip ? "order-2 col-start-6" : ""}`}>
                <FitImage src={b.image} alt={b.alt} sizes="(min-width: 1536px) 1000px, 58vw" />
              </div>
              <div className={`col-span-4 ${flip ? "order-1 col-start-1" : "col-start-9"}`}>
                <span className="font-serif text-6xl italic text-gold-dark">0{i + 1}</span>
                <p className="eyebrow mt-6">{b.eyebrow}</p>
                <h3 className="mt-3 text-display-m">{b.title}</h3>
                <div className="rule mt-6" />
                <p className="mt-6 text-[16px] leading-7 text-ink-soft">{b.text}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
