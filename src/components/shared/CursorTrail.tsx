"use client";

import { useEffect, useRef } from "react";

type P = { x: number; y: number; t: number };

const LIFE = 1100; // колко живее следата (мс)
const GAP = 3; // минимално разстояние между точките (px)
const BG = "#08050f";

/**
 * Тънка бяла линия, която се рисува от курсора (с ♂ отпред и ♀ в края на следата) и бавно избледнява.
 * Стои зад съдържанието и не пречи на кликове. Само за мишка — не се показва на телефони/таблети.
 */
export function CursorTrail() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduce.matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pts: P[] = [];
    const mouse = { x: -1, y: -1, on: false, last: 0 };
    const head = { x: 0, y: 0 };
    let raf = 0;

    const male = (x: number, y: number, a: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = a;
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#fff";
      ctx.fillStyle = BG;
      ctx.beginPath();
      ctx.arc(4, -4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-1.5, 1.5);
      ctx.lineTo(-11, 11);
      ctx.moveTo(-11, 4.5);
      ctx.lineTo(-11, 11);
      ctx.lineTo(-4.5, 11);
      ctx.stroke();
      ctx.restore();
    };
    const female = (x: number, y: number, a: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = a;
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#fff";
      ctx.fillStyle = BG;
      ctx.beginPath();
      ctx.arc(0, -4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, 17);
      ctx.moveTo(-5, 11);
      ctx.lineTo(5, 11);
      ctx.stroke();
      ctx.restore();
    };

    const frame = (now: number) => {
      raf = 0;
      // главата върви след мишката с лек „лаг“ — линията се извива плавно като почерк
      if (mouse.on) {
        head.x += (mouse.x - head.x) * 0.24;
        head.y += (mouse.y - head.y) * 0.24;
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(head.x - last.x, head.y - last.y) > GAP) pts.push({ x: head.x, y: head.y, t: now });
      }
      while (pts.length && now - pts[0].t > LIFE) pts.shift();

      ctx.clearRect(0, 0, w, h);
      const n = pts.length;
      if (n > 1) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#fff";
        for (let i = 1; i < n; i++) {
          const p = pts[i];
          const age = (now - p.t) / LIFE;
          const a = Math.pow(1 - Math.min(1, age), 1.4) * 0.9;
          if (a < 0.02) continue;
          const prev = pts[i - 1];
          const next = pts[i + 1] ?? p;
          const m0x = (prev.x + p.x) / 2, m0y = (prev.y + p.y) / 2;
          const m1x = (p.x + next.x) / 2, m1y = (p.y + next.y) / 2;
          ctx.globalAlpha = a;
          ctx.lineWidth = 0.7 + 2.4 * (i / n);
          ctx.beginPath();
          ctx.moveTo(m0x, m0y);
          ctx.quadraticCurveTo(p.x, p.y, m1x, m1y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        const newest = pts[n - 1];
        const headA = Math.max(0, 1 - (now - newest.t) / LIFE);
        const tail = pts[0];
        const tailA = Math.max(0, 1 - (now - tail.t) / LIFE) * 0.9;
        if (n > 8) female(tail.x, tail.y, tailA);
        male(newest.x, newest.y, headA * 0.95);
      }
      // продължаваме само докато има какво да се рисува или мишката се движи
      if (n > 0 || (mouse.on && now - mouse.last < 400)) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      if (!mouse.on) {
        head.x = e.clientX;
        head.y = e.clientY;
      }
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.on = true;
      mouse.last = performance.now();
      kick();
    };
    const onLeave = () => {
      mouse.on = false;
      kick();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    window.addEventListener("resize", resize);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
