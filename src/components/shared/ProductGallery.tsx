"use client";
import Image from "next/image";
import { Fragment, useEffect, useRef, useState } from "react";
import { FitImage } from "./FitImage";
import { useStore } from "./StoreProvider";

// Една галерия за всички устройства: на мобилен — плъзгане с палец (4:5), на десктоп — голяма снимка + миниатюри.
export function ProductGallery({ video, images }: { video?: { src: string; poster: string } | null; images?: { src: string; alt: string }[] }) {
  const { product } = useStore();
  const list = images ?? product.images;
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const slides = [
    ...list.map((i) => ({ kind: "image" as const, ...i })),
    ...(video ? [{ kind: "video" as const, src: video.src, alt: "Видео на продукта", poster: video.poster }] : []),
  ];

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setIndex(Number((e.target as HTMLElement).dataset.i))),
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll("[data-i]").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="px-5 pt-5 md:px-0 md:pt-0">
      {/* Основна снимка върху светъл полупрозрачен панел */}
      <div className="relative overflow-hidden rounded-[28px] bg-white/[.08] md:rounded-[40px]">
        <div ref={track} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain" aria-roledescription="галерия">
          {slides.map((s, i) => (
            <div key={s.src} data-i={i} className="relative aspect-[5/4] w-full shrink-0 snap-center md:aspect-auto md:h-[min(44vh,400px)]">
              {s.kind === "image" ? (
                <FitImage src={s.src} alt={s.alt} priority={i === 0} sizes="(min-width: 768px) 45vw, 100vw" bare />
              ) : (
                <GalleryVideo src={s.src} poster={s.poster} />
              )}
            </div>
          ))}
        </div>
        {/* Брояч (мобилен) */}
        {slides.length > 1 && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 md:hidden" aria-hidden>
            {slides.map((s, i) => (
              <span key={s.src} className={`h-[3px] rounded-full bg-white transition-all duration-300 ${i === index ? "w-6 opacity-100" : "w-2 opacity-50"}`} />
            ))}
          </div>
        )}
      </div>

      {/* Миниатюри (десктоп): ред под снимката, със стрелки между тях */}
      <div className="mt-5 hidden items-center gap-3 md:flex" role="tablist" aria-label="Снимки на продукта">
        {slides.map((s, i) => (
          <Fragment key={s.src}>
            {i > 0 && (
              <svg aria-hidden width="18" height="34" viewBox="0 0 18 34" fill="none" stroke="rgb(255 255 255 / .18)" strokeWidth="1.5"><path d="m3 3 12 14L3 31" /></svg>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Снимка ${i + 1}`}
              onClick={() => go(i)}
              className={`relative h-[84px] w-[84px] shrink-0 overflow-hidden rounded-2xl bg-[#161616] shadow-[0_10px_24px_rgb(0_0_0/.45)] transition-opacity ${i === index ? "opacity-100 ring-1 ring-wine" : "opacity-70 hover:opacity-100"}`}
            >
              {s.kind === "image" ? (
                <Image src={s.src} alt="" fill sizes="84px" className="object-cover" />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center text-snow">▶</span>
              )}
            </button>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

// Видео без звук; не се пуска автоматично при Save-Data или prefers-reduced-motion
function GalleryVideo({ src, poster }: { src: string; poster: string }) {
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    setAuto(!conn?.saveData && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  return <video src={src} poster={poster} muted autoPlay={auto} loop={auto} controls={!auto} playsInline preload="none" className="absolute inset-0 h-full w-full object-cover" />;
}
