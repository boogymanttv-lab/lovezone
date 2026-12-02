import { FitImage } from "@/components/shared/FitImage";
import Image from "next/image";
import type { Content, ProductImage } from "@/lib/types";
import { AddToCartButton } from "./AddToCartButton";
import { SelectedPrice } from "./Price";

export function FinalCta({ data, image }: { data: Content["finalCta"]; image?: ProductImage }) {
  return (
    <section aria-labelledby="final-h" className="shell mt-10 md:mt-14">
      <div className="neon-panel grid overflow-hidden rounded-[24px] text-snow md:grid-cols-[4fr_8fr]">
        <div className="relative aspect-[16/7] md:aspect-auto md:min-h-[260px]">
          {image && <FitImage src={image.src} alt={image.alt} sizes="(min-width: 768px) 50vw, 100vw" />}
        </div>
        <div className="p-6 md:p-10">
          <p className="eyebrow text-gold-soft">{data.eyebrow}</p>
          <h2 id="final-h" className="mt-2 text-[1.6rem] leading-[1.1] md:text-display-m">
            {data.title} <span className="italic text-gold-soft">{data.accent}</span>
          </h2>
          <SelectedPrice className="mt-4 !flex font-serif text-2xl md:text-3xl" />
          <div className="mt-4">
            <AddToCartButton className="h-14 w-full !bg-white !bg-none text-[15px] !text-[#be123c] !animate-none md:w-auto md:min-w-[260px] md:px-12" />
          </div>
          <p className="mt-3 text-[13px] text-snow/70">{data.note}</p>
        </div>
      </div>
    </section>
  );
}
