"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useStore } from "./StoreProvider";

// Една галерия за всички устройства: на мобилен — плъзгане с палец (4:5), на десктоп — голяма снимка + миниатюри.
export function ProductGallery({ video }: { video?: { src: string; poster: string } | null }) {
  const { product } = useStore();
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const slides = [
    ...product.images.map((i) => ({ kind: "image" as const, ...i })),
    ...(video ? [{ kind: "video" as const, src: video.src, alt: "Видео на LoveZone", poster: video.poster }] : []),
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
    <div className="md:grid md:grid-cols-[76px_1fr] md:gap-4">
      {/* Миниатюри (десктоп) */}
      <div className="hidden flex-col gap-3 md:flex" role="tablist" aria-label="Снимки на продукта">
        {slides.map((s, i) => (
          <button
            key={s.src}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Снимка ${i + 1}`}
            onClick={() => go(i)}
            className={`relative aspect-[4/5] w-full overflow-hidden bg-cream-deep transition-opacity ${i === index ? "opacity-100 outline outline-1 outline-offset-2 outline-wine" : "opacity-60 hover:opacity-100"}`}
          >
            {s.kind === "image" ? (
              <Image src={s.src} alt="" fill sizes="76px" className="object-cover" />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center bg-cream-deep text-snow">▶</span>
            )}
          </button>
        ))}
      </div>

      <div className="relative">
        <div ref={track} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain" aria-roledescription="галерия">
          {slides.map((s, i) => (
            <div key={s.src} data-i={i} className="relative aspect-[4/5] w-full shrink-0 snap-center bg-cream-deep">
              {s.kind === "image" ? (
                <Image
                  src={s.src}
                  alt={s.alt}
                  fill
                  priority={i === 0}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                />
              ) : (
                <GalleryVideo src={s.src} poster={s.poster} />
              )}
            </div>
          ))}
        </div>
        {/* Брояч (мобилен) */}
        <div className="pointer-events-none absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5 md:hidden" aria-hidden>
          {slides.map((s, i) => (
            <span key={s.src} className={`h-[3px] rounded-full bg-cream transition-all duration-300 ${i === index ? "w-6 opacity-100" : "w-2 opacity-60"}`} />
          ))}
        </div>
        <span className="absolute right-4 top-4 bg-cream/90 px-2 py-1 text-[11px] tabular-nums tracking-widest text-ink-soft md:hidden">
          {index + 1} / {slides.length}
        </span>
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
