import type { Content } from "@/lib/types";

export function HowItWorks({ data }: { data: Content["howItWorks"] }) {
  if (!data.steps.length) return null;
  return (
    <section id="kak-raboti" aria-labelledby="kak-raboti-h" className="shell mt-8 scroll-mt-24 md:mt-12">
      <div className="md:flex md:items-end md:justify-between md:gap-10">
        <h2 id="kak-raboti-h" className="text-[1.6rem] leading-tight md:text-display-l">
          {data.title} <span className="neon-text italic">{data.accent}</span>
        </h2>
        <p className="mt-2 max-w-md text-[14px] leading-6 text-ink-soft md:mt-0">{data.intro}</p>
      </div>
      <ol className="mt-6 grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] md:gap-5">
        {data.steps.map((s, i) => (
          <li key={s.title} className="line-card flex gap-4 px-4 py-5 md:block md:px-5 md:py-6">
            <span aria-hidden className="neon-text font-serif text-[2.2rem] italic leading-none md:text-[3rem]">{i + 1}</span>
            <div>
              <h3 className="text-[1.2rem] leading-snug md:mt-4 md:text-[1.35rem]">{s.title}</h3>
              <p className="mt-1.5 text-[14px] leading-6 text-ink-soft">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
