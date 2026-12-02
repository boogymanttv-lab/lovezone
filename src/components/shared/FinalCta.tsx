import { FitImage } from "@/components/shared/FitImage";
import Image from "next/image";
import type { Content, ProductImage } from "@/lib/types";
import { AddToCartButton } from "./AddToCartButton";
import { SelectedPrice } from "./Price";

export function FinalCta({ data, image }: { data: Content["finalCta"]; image?: ProductImage }) {
  return (
    <section aria-labelledby="final-h" className="shell mt-20 md:mt-32">
      <div className="neon-panel grid overflow-hidden rounded-[28px] text-snow md:grid-cols-[5fr_7fr]">
        <div className="relative aspect-[16/9] md:aspect-auto md:min-h-[380px]">
          {image && <FitImage src={image.src} alt={image.alt} sizes="(min-width: 768px) 50vw, 100vw" />}
        </div>
        <div className="p-7 md:p-14 lg:p-20">
          <p className="eyebrow text-gold-soft">{data.eyebrow}</p>
          <h2 id="final-h" className="mt-3 text-[2rem] leading-[1.08] md:text-display-l">
            {data.title} <span className="italic text-gold-soft">{data.accent}</span>
          </h2>
          <SelectedPrice className="mt-6 !flex font-serif text-3xl md:text-4xl" />
          <div className="mt-6">
            <AddToCartButton className="h-14 w-full !bg-white !bg-none text-[15px] !text-[#be123c] !animate-none md:w-auto md:min-w-[260px] md:px-12" />
          </div>
          <p className="mt-4 text-[13px] text-snow/70">{data.note}</p>
        </div>
      </div>
    </section>
  );
}
