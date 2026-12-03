import Link from "next/link";
import { getStore } from "@/lib/content/store";

// Логото се сменя от Админ → Настройки → Лого. Без качено лого се показва текстовото „LoveZone“.
// `scale` смалява/уголемява качената снимка според мястото (мобилен хедър, футър…).
export async function Logo({ className = "", scale = 1, priority = false }: { className?: string; scale?: number; priority?: boolean }) {
  const { logoUrl, logoHeight } = (await getStore()).settings.brand;
  if (logoUrl) {
    return (
      <Link href="/" aria-label="LoveZone — начало" className="inline-flex shrink-0 items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl}
          alt="LoveZone"
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          style={{ height: `${Math.round(logoHeight * scale)}px` }}
          className="block w-auto max-w-[240px] object-contain"
        />
      </Link>
    );
  }
  return (
    <Link href="/" aria-label="LoveZone — начало" className={`group inline-flex flex-col font-sans font-extrabold uppercase leading-[0.86] tracking-[0.02em] ${className}`}>
      <span className="text-[0.64em] text-[#ff4f9f] [text-shadow:0_0_14px_rgb(255_61_143/.7)]">Love</span>
      <span className="text-[0.64em] text-[#27dcff] [text-shadow:0_0_14px_rgb(31_216_255/.7)]">Zone</span>
    </Link>
  );
}
