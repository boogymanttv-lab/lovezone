import Image from "next/image";

// Снимка, която винаги се вижда ЦЯЛА (без рязане), каквито и да са размерите ѝ. Свободното място в рамката
// е със спокоен тъмен фон (без замъгляване). Родителят трябва да е `relative` със зададена височина/пропорция.
type Props = { src: string; alt: string; sizes?: string; priority?: boolean; plain?: boolean; lazy?: boolean; bare?: boolean; className?: string };

export function FitImage({ src, alt, sizes = "100vw", priority = false, plain = false, lazy = true, bare = false, className = "" }: Props) {
  return (
    <>
      {!bare && <span aria-hidden className="absolute inset-0 bg-[#161616]" />}
      {plain ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading={lazy && !priority ? "lazy" : "eager"} decoding="async" className={`absolute inset-0 h-full w-full object-contain ${className}`} />
      ) : (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} fetchPriority={priority ? "high" : "auto"} className={`object-contain ${className}`} />
      )}
    </>
  );
}
