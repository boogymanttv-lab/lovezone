import Image from "next/image";
import type { Content, ProductImage } from "@/lib/types";
import { AddToCartButton } from "./AddToCartButton";
import { SelectedPrice } from "./Price";

export function FinalCta({ data, image }: { data: Content["finalCta"]; image?: ProductImage }) {
  return (
    <section aria-labelledby="final-h" className="shell mt-20 md:mt-32">
      <div className="grid overflow-hidden bg-wine text-cream md:grid-cols-2">
        <div className="relative aspect-[4/3] md:aspect-auto">
          {image && <Image src={image.src} alt={image.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />}
        </div>
        <div className="p-7 md:p-16">
          <p className="eyebrow text-gold-soft">{data.eyebrow}</p>
          <h2 id="final-h" className="mt-3 text-[2rem] leading-[1.08] md:text-display-l">
            {data.title} <span className="italic text-gold-soft">{data.accent}</span>
          </h2>
          <SelectedPrice className="mt-6 font-serif text-3xl" />
          <AddToCartButton className="mt-6 h-14 w-full !bg-cream text-[15px] !text-wine hover:!bg-white md:w-auto md:px-10" />
          <p className="mt-4 text-[13px] text-cream/70">{data.note}</p>
        </div>
      </div>
    </section>
  );
}
