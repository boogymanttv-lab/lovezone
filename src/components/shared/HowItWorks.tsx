import type { Content } from "@/lib/types";

export function HowItWorks({ data }: { data: Content["howItWorks"] }) {
  if (!data.steps.length) return null;
  return (
    <section id="kak-raboti" aria-labelledby="kak-raboti-h" className="mt-20 scroll-mt-24 bg-cream-deep py-16 text-snow md:mt-32 md:py-28">
      <div className="shell md:grid md:grid-cols-12 md:gap-10">
        <div className="md:col-span-4">
          <p className="eyebrow text-gold">Как се играе</p>
          <h2 id="kak-raboti-h" className="mt-3 text-[2rem] leading-[1.08] md:mt-4 md:text-display-l">
            {data.title} <span className="italic text-gold-soft">{data.accent}</span>
          </h2>
          <p className="mt-5 max-w-sm text-[15px] leading-7 text-snow/70">{data.intro}</p>
        </div>
        <ol className="mt-10 md:col-span-7 md:col-start-6 md:mt-0">
          {data.steps.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[56px_1fr] gap-4 border-t border-snow/15 py-7 md:grid-cols-[96px_1fr] md:py-9">
              <span aria-hidden className="font-serif text-[2.6rem] italic leading-none text-gold md:text-[3.6rem]">{i + 1}</span>
              <div>
                <h3 className="text-[1.5rem] leading-tight md:text-[1.9rem]">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-snow/70">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
