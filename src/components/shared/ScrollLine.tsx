"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Тънка бяла линия, която се „рисува“ по страницата, докато се скролира.
 * В началото стои ♀, а ♂ тича по върха на линията — като на кутията на играта.
 */
export function ScrollLine() {
  const pathRef = useRef<SVGPathElement>(null);
  const maleRef = useRef<SVGGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [d, setD] = useState("");

  // размери на страницата → нов път
  useEffect(() => {
    const measure = () => {
      const w = document.documentElement.clientWidth;
      const h = document.documentElement.scrollHeight;
      setSize((s) => (Math.abs(s.w - w) < 2 && Math.abs(s.h - h) < 8 ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const { w, h } = size;
    if (!w || !h) return;
    const mobile = w < 768;
    const left = w * (mobile ? 0.045 : 0.02);
    const right = w * (mobile ? 0.955 : 0.98);
    const step = mobile ? 520 : 640;
    let y = 150;
    let x = left;
    let path = `M ${x} ${y}`;
    let dir = 1;
    while (y < h - 120) {
      const ny = Math.min(y + step, h - 60);
      const nx = dir > 0 ? right : left;
        path += ` C ${x} ${y + (ny - y) * 0.62}, ${nx} ${ny - (ny - y) * 0.62}, ${nx} ${ny}`;
      // малка примка в края — като линията на кутията
      const r = mobile ? 14 : 20;
      path += ` c ${dir * r} ${r * 0.6}, ${dir * r} ${r * 2.4}, ${-dir * 2} ${r * 2.4}`;
      y = ny + r * 2.4;
      x = nx - dir * 2;
      dir = -dir;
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
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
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
  const sw = size.w < 768 ? 1.25 : 1.6;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 overflow-hidden" style={{ height: size.h }}>
      <svg width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} className="block" fill="none" stroke="#fff" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
        <path ref={pathRef} d={d} opacity={size.w < 768 ? 0.3 : 0.42} style={{ strokeDashoffset: 0 }} />
        {/* ♀ в началото */}
        <g opacity="0.85" transform={`translate(${size.w * (size.w < 768 ? 0.045 : 0.02)} 150) scale(1.3)`}>
          <circle cx="0" cy="-16" r="9" fill="#08050f" />
          <path d="M0 -7 V12 M-6 5 H6" />
        </g>
        {/* ♂ на върха */}
        <g ref={maleRef} opacity="0.9">
          <circle cx="-5" cy="5" r="9" fill="#08050f" />
          <path d="M1.5 -1.5 L13 -13 M5 -13 H13 V-5" />
        </g>
      </svg>
    </div>
  );
}
