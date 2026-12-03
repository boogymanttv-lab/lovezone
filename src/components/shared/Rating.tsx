import type { PublicReview } from "@/lib/types";

// Звезди под заглавието: оранжеви според реалната средна оценка; без отзиви — бледи.
export function Rating({ reviews }: { reviews: PublicReview[] }) {
  const n = reviews.length;
  const avg = n ? reviews.reduce((s, r) => s + r.rating, 0) / n : 0;
  const full = Math.round(avg);
  return (
    <a href="/otzivi" className="mt-2 inline-flex flex-col" aria-label={n ? `Оценка ${avg.toFixed(1)} от 5, ${n} отзива` : "Все още няма отзиви"}>
      <span aria-hidden className="flex gap-1 text-[22px] leading-none md:text-[24px]">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={i < full ? "text-[#f5a62b]" : "text-white/25"}>★</span>
        ))}
      </span>
      <span className="mt-1 text-[11px] text-ink-soft">{n} {n === 1 ? "отзив" : "отзива"}</span>
    </a>
  );
}
