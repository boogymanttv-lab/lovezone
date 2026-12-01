import type { PublicReview } from "@/lib/types";

const Stars = ({ n }: { n: number }) => (
  <span aria-label={`${n} от 5 звезди`} className="tracking-[0.15em] text-gold">
    {"★".repeat(n)}
    <span className="text-cream-line">{"★".repeat(5 - n)}</span>
  </span>
);

export function Reviews({ reviews, email }: { reviews: PublicReview[]; email: string }) {
  const list = reviews;
  const avg = list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0;

  return (
    <section id="otzivi" aria-labelledby="otzivi-h" className="shell mt-20 scroll-mt-24 md:mt-32">
      <div className="md:flex md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Отзиви</p>
          <h2 id="otzivi-h" className="mt-3 text-[2rem] leading-[1.08] md:text-display-l">Какво казват двойките</h2>
        </div>
        {list.length > 0 && (
          <p className="mt-4 flex items-center gap-3 text-sm text-ink-soft md:mt-0">
            <span className="font-serif text-4xl text-ink">{avg.toFixed(1).replace(".", ",")}</span>
            <span><Stars n={Math.round(avg)} /><br />{list.length} {list.length === 1 ? "отзив" : "отзива"}</span>
          </p>
        )}
      </div>

      {list.length ? (
        <div className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-12 md:gap-6 md:overflow-visible md:px-0">
          {list.map((r, i) => (
            <figure
              key={r.id}
              className={`w-[85%] shrink-0 snap-start border-t border-ink pt-6 md:w-auto ${i % 3 === 0 ? "md:col-span-5" : i % 3 === 1 ? "md:col-span-4" : "md:col-span-3"}`}
            >
              <Stars n={r.rating} />
              <blockquote className="mt-4">
                <p className="font-serif text-[1.35rem] leading-snug">„{r.title}“</p>
                <p className="mt-3 text-[15px] leading-7 text-ink-soft">{r.body}</p>
              </blockquote>
              <figcaption className="mt-5 text-xs uppercase tracking-[0.14em] text-ink-mute">
                {r.author}{r.city ? `, ${r.city}` : ""}{r.verified ? " · Проверена покупка" : ""}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="mt-10 border-y border-cream-line py-10 md:grid md:grid-cols-12 md:gap-10">
          <p className="font-serif text-[1.6rem] italic leading-snug md:col-span-7">
            Събираме първите отзиви от нашите клиенти. Ако вече сте играли LoveZone — ще се радваме да споделите.
          </p>
          {email && (
            <div className="mt-6 md:col-span-4 md:col-start-9 md:mt-0">
              <a href={`mailto:${email}?subject=Отзив за LoveZone`} className="btn-ghost h-12 px-6 text-sm">Напишете отзив</a>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
