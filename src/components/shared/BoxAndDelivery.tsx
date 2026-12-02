import Link from "next/link";
import { FitImage } from "@/components/shared/FitImage";
import { formatMoney } from "@/lib/money";
import type { Content, ShippingSettings } from "@/lib/types";

const isPlaceholder = (v: string) => /\[ПОПЪЛНЕТЕ/.test(v);

// „В кутията“ и „Дискретна доставка“ — две равни карти една до друга вместо две дълги секции.
export function BoxAndDelivery({ specs, discreet, shipping }: { specs: Content["specs"]; discreet: Content["discreet"]; shipping: ShippingSettings }) {
  const rows = specs.rows.filter(([k, v]) => k && v && !isPlaceholder(v)); // незапълнени редове не се публикуват
  return (
    <section className="shell mt-10 grid gap-5 md:mt-14 md:grid-cols-2">
      {rows.length > 0 && (
        <article aria-labelledby="kutia-h" className="line-card flex flex-col overflow-hidden">
          <div className="relative aspect-[16/9] bg-cream-deep md:aspect-[2/1]">
            <FitImage src={specs.image} alt={specs.alt} sizes="(min-width: 768px) 50vw, 100vw" />
          </div>
          <div className="flex-1 p-5 md:p-6">
            <p className="eyebrow">В кутията</p>
            <h2 id="kutia-h" className="mt-1.5 text-[1.3rem] leading-snug md:text-[1.5rem]">{specs.title}</h2>
            <dl className="mt-4 border-t border-cream-line">
              {rows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[110px_1fr] gap-3 border-b border-cream-line py-2.5 text-[14px]">
                  <dt className="text-ink-mute">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </article>
      )}
      <article aria-labelledby="diskretno-h" className="line-card flex flex-col overflow-hidden">
        <div className="relative aspect-[16/9] bg-cream-deep md:aspect-[2/1]">
          <FitImage src={discreet.image} alt={discreet.alt} sizes="(min-width: 768px) 50vw, 100vw" />
        </div>
        <div className="flex-1 p-5 md:p-6">
          <p className="eyebrow">Доставка</p>
          <h2 id="diskretno-h" className="mt-1.5 text-[1.3rem] leading-snug md:text-[1.5rem]">
            {discreet.title} <span className="neon-text italic">{discreet.accent}</span>
          </h2>
          <ul className="mt-4 space-y-2.5 text-[14px] leading-6 text-ink-soft">
            {discreet.points.map((p) => (
              <li key={p} className="border-l border-gold pl-3">{p}</li>
            ))}
            {shipping.freeOverMinor !== null && <li className="border-l border-gold pl-3">Безплатна доставка над {formatMoney(shipping.freeOverMinor)}.</li>}
          </ul>
          <Link href="/dostavka-i-plashtane" className="link mt-4 inline-block text-sm">Цени и срокове за доставка</Link>
        </div>
      </article>
    </section>
  );
}
