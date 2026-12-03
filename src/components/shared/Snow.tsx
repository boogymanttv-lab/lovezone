"use client";
import { useEffect, useRef } from "react";

// Падащ сняг: истински шестолъчни снежинки (3 вида кристали) в различни размери, леко въртене и люлеене.
// Включва се от Админ → Настройки → Празнична украса. Не пречи на кликовете; спира при скрит таб
// и не се показва при „намалено движение“.

type Flake = { x: number; y: number; size: number; vy: number; sway: number; phase: number; rot: number; spin: number; a: number; kind: number };

const SPRITE = 96; // размер на заготовката (px), рисувана веднъж

// Рисува един кристал в центъра на canvas с радиус R
function drawCrystal(ctx: CanvasRenderingContext2D, R: number, kind: number) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 3) * i);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -R);
    if (kind === 0) {
      // разклонени рамена (като на снимката)
      for (const [at, len] of [[0.38, 0.3], [0.62, 0.24], [0.82, 0.15]] as const) {
        ctx.moveTo(0, -R * at);
        ctx.lineTo(-R * len, -R * (at + len * 0.9));
        ctx.moveTo(0, -R * at);
        ctx.lineTo(R * len, -R * (at + len * 0.9));
      }
    } else if (kind === 1) {
      // V-образни върхове + вътрешен шестоъгълник
      ctx.moveTo(-R * 0.22, -R * 0.78);
      ctx.lineTo(0, -R * 0.58);
      ctx.lineTo(R * 0.22, -R * 0.78);
      ctx.moveTo(-R * 0.16, -R * 0.42);
      ctx.lineTo(0, -R * 0.3);
      ctx.lineTo(R * 0.16, -R * 0.42);
      ctx.moveTo(0, -R * 0.26);
      ctx.lineTo(R * 0.26 * Math.sin(Math.PI / 3), -R * 0.26 * Math.cos(Math.PI / 3));
    } else {
      // фини клонки по цялото рамо
      for (const at of [0.3, 0.5, 0.7]) {
        const len = 0.18 + (1 - at) * 0.12;
        ctx.moveTo(0, -R * at);
        ctx.lineTo(-R * len, -R * (at + len * 0.6));
        ctx.moveTo(0, -R * at);
        ctx.lineTo(R * len, -R * (at + len * 0.6));
      }
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.07, 0, Math.PI * 2);
  ctx.fill();
}

function makeSprites(dpr: number) {
  return [0, 1, 2].map((kind) => {
    const c = document.createElement("canvas");
    c.width = c.height = SPRITE * dpr;
    const g = c.getContext("2d")!;
    g.scale(dpr, dpr);
    g.translate(SPRITE / 2, SPRITE / 2);
    g.strokeStyle = "#fff";
    g.fillStyle = "#fff";
    g.shadowColor = "rgba(255,255,255,.9)";
    g.shadowBlur = 6;
    g.lineWidth = kind === 1 ? 3.2 : 3;
    drawCrystal(g, SPRITE * 0.42, kind);
    return c;
  });
}

export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.style.display = "block";
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sprites = makeSprites(dpr);
    let w = 0, h = 0, raf = 0, last = 0, flakes: Flake[] = [];

    const make = (top = false): Flake => {
      const big = Math.random();
      const size = big > 0.9 ? 26 + Math.random() * 14 : big > 0.55 ? 15 + Math.random() * 9 : 8 + Math.random() * 6;
      return {
        x: Math.random() * w,
        y: top ? -size : Math.random() * h,
        size,
        vy: 0.25 + size / 40 + Math.random() * 0.35,
        sway: 0.3 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.012,
        a: 0.55 + Math.random() * 0.4,
        kind: Math.floor(Math.random() * 3),
      };
    };
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flakes = Array.from({ length: Math.min(70, Math.round(w / 22)) }, () => make());
    };
    const tick = (t: number) => {
      const k = last ? Math.min((t - last) / 16.7, 3) : 1; // еднаква скорост при 60/120 Hz
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy * k;
        f.x += Math.sin(t / 1600 + f.phase) * f.sway * 0.35 * k;
        f.rot += f.spin * k;
        if (f.y > h + f.size) Object.assign(f, make(true));
        if (f.x > w + f.size) f.x = -f.size;
        else if (f.x < -f.size) f.x = w + f.size;
        ctx.save();
        ctx.globalAlpha = f.a;
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.drawImage(sprites[f.kind], -f.size / 2, -f.size / 2, f.size, f.size);
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (!document.hidden) raf = requestAnimationFrame(tick);
    };
    resize();
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[60] hidden h-full w-full" />;
}
