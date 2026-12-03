import { FitImage } from "@/components/shared/FitImage";
import type { Content, ProductImage } from "@/lib/types";
import { AddToCartButton } from "./AddToCartButton";
import { SelectedPrice, SelectedPackLabel } from "./Price";

// Финален призив: малиново „хапче“ в центъра, върху циан преливане (секцията около него го рисува).
export function FinalCta({ data, image }: { data: Content["finalCta"]; image?: ProductImage }) {
  return (
    <section aria-labelledby="final-h" className="shell pt-12 md:pt-16">
      <div className="mx-auto flex max-w-[820px] flex-col items-center gap-5 rounded-[36px] bg-wine px-6 py-7 text-snow shadow-[0_24px_50px_rgb(0_0_0/.4)] md:flex-row md:gap-10 md:rounded-full md:py-8 md:pl-20 md:pr-16">
        <div className="relative h-[170px] w-[200px] shrink-0 md:h-[200px] md:w-[230px]">
          {image && <FitImage src={image.src} alt={image.alt} sizes="240px" bare />}
        </div>
        <div className="text-center md:text-left">
          <h2 id="final-h" className="text-[1.5rem] font-bold leading-[1.15] md:text-[1.75rem]">
            {data.title}
            <br />
            <span className="italic">{data.accent}</span>
          </h2>
          <SelectedPackLabel className="mt-1 text-[13px] text-snow/90" />
          <SelectedPrice className="mt-2 !flex justify-center text-[1.9rem] md:justify-start" />
          <AddToCartButton className="mt-4 h-11 px-8 text-[15px] !bg-white !text-wine hover:!bg-[#ffeaf2]" />
        </div>
      </div>
    </section>
  );
}
