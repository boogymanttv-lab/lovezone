import Link from "next/link";
import { formatMoney } from "@/lib/money";
import { productPath } from "@/lib/catalog/paths";
import { isSoldOut } from "@/lib/content/store";
import type { CatalogProduct } from "@/lib/types";
import { FitImage } from "./FitImage";

// Карта на продукт в каталога: снимка, име, кратко описание, цена „от“
export function ProductCard({ entry, flagshipSlug, priority = false }: { entry: CatalogProduct; flagshipSlug: string; priority?: boolean }) {
  const { product, offers } = entry;
  const href = productPath(product.slug, flagshipSlug);
  const min = offers.length ? Math.min(...offers.map((o) => o.priceMinor)) : null;
  const badge = offers.find((o) => o.badge)?.badge ?? null;
  const out = isSoldOut(entry);
  return (
    <Link href={href} className="neon-card group flex flex-col overflow-hidden">
      <span className="relative block aspect-square w-full overflow-hidden">
        {product.images[0] && <FitImage src={product.images[0].src} alt={product.images[0].alt} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw" priority={priority} className="transition-transform duration-500 group-hover:scale-[1.03]" />}
        {(out || badge) && (
          <span className="absolute left-3 top-3 rounded-[4px] bg-gold px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#03212b] shadow-[0_0_12px_rgb(31_216_255/.6)]">{out ? "Изчерпано" : badge}</span>
        )}
      </span>
      <span className="flex flex-1 flex-col gap-1 p-3.5">
        <span className="font-serif text-[1.05rem] leading-tight">{product.name}</span>
        {(product.shortText || product.subhead) && <span className="line-clamp-2 text-[13px] leading-5 text-ink-soft">{product.shortText || product.subhead}</span>}
        <span className="mt-auto pt-3 text-sm">{min !== null ? <>{offers.length > 1 ? "от " : ""}<b className="font-semibold tabular-nums">{formatMoney(min)}</b></> : <span className="text-ink-mute">Скоро</span>}</span>
      </span>
    </Link>
  );
}
