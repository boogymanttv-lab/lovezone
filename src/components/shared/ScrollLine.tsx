"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Тънка бяла линия, която се „рисува“ по страницата, докато се скролира.
 * В началото стои ♀, а ♂ тича по върха на линията — като на кутията на играта.
 */
export function ScrollLine() {
  const pathRef = useRef<SVGPathElement>(null);
  const maleRef = useRef<SVGGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0, m: 0 });
  const [d, setD] = useState("");

  // размери на страницата → нов път
  useEffect(() => {
    const measure = () => {
      const w = document.documentElement.clientWidth;
      // Височината се взема само от <main> (не от scrollHeight) — иначе самата линия
      // държи страницата дълга и след преминаване към по-къса страница остава празно място.
      const main = document.getElementById("main");
      const m = main ? Math.round(main.getBoundingClientRect().bottom + window.scrollY) : 0;
      setSize((s) => (Math.abs(s.w - w) < 2 && Math.abs(s.m - m) < 8 ? s : { w, h: m, m }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    const mainEl = document.getElementById("main");
    if (mainEl) ro.observe(mainEl);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const { w, h, m } = size;
    if (!w || !h) return;
    const mobile = w < 768;
    // Мотив, снет от линията на кутията (координати спрямо началото; ширина ~933)
    const M: number[][] = [
      [40, 10, 55, 68, 90, 66],
      [120, 64, 112, 22, 152, 10],
      [185, 0, 235, 0, 240, 30],
      [245, 60, 195, 65, 185, 38],
      [178, 15, 215, 25, 255, 45],
      [320, 85, 400, 85, 470, 62],
      [540, 40, 600, 95, 670, 72],
      [740, 50, 750, -96, 828, -98],
      [885, -100, 933, -12, 933, 52],
    ];
    const margin = w * (mobile ? 0.04 : 0.03);
    const r = mobile ? 26 : 46; // радиус на завоя в края
    const ml = margin + r;
    const sx = (w - margin - ml) / 933;
    const sy = Math.min(1, Math.max(0.55, sx * 1.15));
    const gap = mobile ? 480 : 580;
    let y0 = 150;
    let path = "";
    for (let row = 0; ; row++) {
      const flip = row % 2 === 1;
      const X = (v: number) => (flip ? w - ml - v * sx : ml + v * sx);
      const Y = (v: number) => y0 + v * sy;
      if (row === 0) path += `M ${X(0)} ${Y(0)}`;
      for (const [a1, b1, a2, b2, a3, b3] of M) path += ` C ${X(a1)} ${Y(b1)}, ${X(a2)} ${Y(b2)}, ${X(a3)} ${Y(b3)}`;
      if (y0 + gap + 140 > m) break; // последният ред свършва тук — линията не излиза извън съдържанието
      const E = X(933);
      const inw = flip ? 1 : -1;
      const endY = Y(52);
      const ny = y0 + gap;
      const D = ny - r - endY;
      const bulge = (mobile ? 28 : 56) * (row % 2 ? 1 : 0.8);
      // слизане покрай ръба с лек S-завой, после заоблен завой навътре към следващия ред
      path += ` C ${E} ${endY + D * 0.2}, ${E + inw * bulge} ${endY + D * 0.3}, ${E + inw * bulge} ${endY + D * 0.5}`;
      path += ` C ${E + inw * bulge} ${endY + D * 0.7}, ${E} ${endY + D * 0.7}, ${E} ${ny - r}`;
      path += ` C ${E} ${ny - r * 0.4}, ${E + inw * r * 0.4} ${ny}, ${E + inw * r} ${ny}`;
      y0 = ny;
    }
    setD(path);
  }, [size]);

  useEffect(() => {
    const path = pathRef.current;
    const male = maleRef.current;
    if (!path || !d) return;
    const total = path.getTotalLength();
    path.style.strokeDasharray = `${total}`;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const update = () => {
      raf = 0;
      const main = document.getElementById("main");
      const end = main ? main.getBoundingClientRect().bottom + window.scrollY : document.documentElement.scrollHeight;
      const max = Math.max(1, end - window.innerHeight);
      const p = reduce ? 1 : Math.min(1, Math.max(0.015, (window.scrollY / max) * 0.92 + 0.04));
      const len = total * p;
      path.style.strokeDashoffset = `${total - len}`;
      const pt = path.getPointAtLength(len);
      male?.setAttribute("transform", `translate(${pt.x} ${pt.y}) scale(1.3)`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [d]);

  if (!size.h) return <div aria-hidden />;
  const sw = size.w < 768 ? 2.1 : 3;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 overflow-hidden" style={{ height: size.h }}>
      <svg width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} className="block" fill="none" stroke="#fff" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
        <path ref={pathRef} d={d} opacity={size.w < 768 ? 0.5 : 0.6} style={{ strokeDashoffset: 0 }} />
        {/* ♀ в началото */}
        <g opacity="0.85" transform={`translate(${size.w * (size.w < 768 ? 0.04 : 0.03) + (size.w < 768 ? 26 : 46)} 150) scale(1.3)`}>
          <circle cx="0" cy="-16" r="9" fill="#08050f" />
          <path d="M0 -7 V12 M-6 5 H6" />
        </g>
        {/* ♂ на върха */}
        <g ref={maleRef} opacity="0.9">
          <circle cx="5" cy="-5" r="9" fill="#08050f" />
          <path d="M-1.5 1.5 L-13 13 M-13 5 V13 H-5" />
        </g>
      </svg>
    </div>
  );
}
