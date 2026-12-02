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
    <Link href="/" aria-label="LoveZone — начало" className={`group inline-flex items-baseline font-serif leading-none ${className}`}>
      <span className="text-wine">Love</span>
      <span className="italic text-ink transition-colors group-hover:text-wine">Zone</span>
      <span aria-hidden className="ml-1 inline-block h-1.5 w-1.5 translate-y-[-0.2em] rounded-full bg-gold" />
    </Link>
  );
}
