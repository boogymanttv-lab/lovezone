import Image from "next/image";

// Снимка, която винаги се вижда ЦЯЛА (без рязане), каквито и да са размерите ѝ. Свободното място в рамката
// се запълва със замъглено копие на същата снимка. Родителят трябва да е `relative` със зададена височина/пропорция.
type Props = { src: string; alt: string; sizes?: string; priority?: boolean; plain?: boolean; lazy?: boolean; className?: string };

export function FitImage({ src, alt, sizes = "100vw", priority = false, plain = false, lazy = true, className = "" }: Props) {
  return (
    <>
      <span aria-hidden className="absolute inset-0 overflow-hidden bg-cream-deep">
        {plain ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full scale-125 object-cover opacity-60 blur-2xl" />
        ) : (
          <Image src={src} alt="" fill sizes="48px" quality={30} className="scale-125 object-cover opacity-60 blur-xl" />
        )}
      </span>
      {plain ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading={lazy && !priority ? "lazy" : "eager"} decoding="async" className={`absolute inset-0 h-full w-full object-contain ${className}`} />
      ) : (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} fetchPriority={priority ? "high" : "auto"} className={`object-contain ${className}`} />
      )}
    </>
  );
}
