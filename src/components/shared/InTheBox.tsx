import { FitImage } from "@/components/shared/FitImage";
import Image from "next/image";
import type { Content } from "@/lib/types";

const isPlaceholder = (v: string) => /\[ПОПЪЛНЕТЕ/.test(v);

export function InTheBox({ data }: { data: Content["specs"] }) {
  // Редове с незапълнени данни НЕ се публикуват
  const rows = data.rows.filter(([k, v]) => k && v && !isPlaceholder(v));
  if (!rows.length) return null;
  return (
    <section aria-labelledby="kutia-h" className="shell mt-20 md:mt-32 md:grid md:grid-cols-12 md:items-start md:gap-10">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-cream-deep md:col-span-5">
        <FitImage src={data.image} alt={data.alt} sizes="(min-width: 768px) 40vw, 100vw" />
      </div>
      <div className="mt-8 md:col-span-6 md:col-start-7 md:mt-10">
        <p className="eyebrow">В кутията</p>
        <h2 id="kutia-h" className="mt-3 text-[2rem] leading-[1.08] md:text-display-l">{data.title}</h2>
        <dl className="mt-8 border-t border-ink/80">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[120px_1fr] gap-4 border-b border-cream-line py-4 text-[15px] md:grid-cols-[180px_1fr]">
              <dt className="text-ink-mute">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
