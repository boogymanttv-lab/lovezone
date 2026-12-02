import { FitImage } from "@/components/shared/FitImage";
import Image from "next/image";
import Link from "next/link";
import { formatMoney } from "@/lib/money";
import type { Content, ShippingSettings } from "@/lib/types";

export function DiscreetDelivery({ data, shipping }: { data: Content["discreet"]; shipping: ShippingSettings }) {
  return (
    <section aria-labelledby="diskretno-h" className="mt-20 bg-cream-deep md:mt-32">
      <div className="shell grid gap-10 py-16 md:grid-cols-12 md:items-center md:py-24">
        <div className="md:col-span-5">
          <p className="eyebrow">Доставка</p>
          <h2 id="diskretno-h" className="mt-3 text-[2rem] leading-[1.08] md:text-display-l">
            {data.title} <span className="neon-text italic">{data.accent}</span>
          </h2>
          <ul className="mt-8 space-y-4 text-[15px] leading-6 text-ink-soft">
            {data.points.map((p) => (
              <li key={p} className="border-l border-gold pl-4">{p}</li>
            ))}
            {shipping.freeOverMinor !== null && <li className="border-l border-gold pl-4">Безплатна доставка над {formatMoney(shipping.freeOverMinor)}.</li>}
          </ul>
          <Link href="/dostavka-i-plashtane" className="link mt-8 inline-block text-sm">Цени и срокове за доставка</Link>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] md:col-span-6 md:col-start-7">
          <FitImage src={data.image} alt={data.alt} sizes="(min-width: 768px) 50vw, 100vw" />
        </div>
      </div>
    </section>
  );
}
