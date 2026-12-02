import Link from "next/link";
import type { Metadata } from "next";
import { PageIntro } from "@/components/shared/PageIntro";
import { SubscribeForm } from "@/components/marketing/SubscribeForm";
import { confirmSubscription } from "@/lib/marketing/subscribers";

export const metadata: Metadata = { title: "Потвърждение на абонамента", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Потвърждението става с бутон (не при самото отваряне), за да не го „потвърждават“ пощенските скенери
async function confirm(f: FormData) {
  "use server";
  const { redirect } = await import("next/navigation");
  redirect(`/abonament/potvrdi?t=${encodeURIComponent(String(f.get("t") ?? ""))}&go=1`);
}

export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ t?: string; go?: string }> }) {
  const { t = "", go } = await searchParams;
  if (!go)
    return (
      <>
        <PageIntro eyebrow="Абонамент" title="Потвърдете абонамента си" lead="Натиснете бутона, за да потвърдите и да получите личния си код за отстъпка." />
        <div className="shell mt-8">
          <form action={confirm}>
            <input type="hidden" name="t" value={t} />
            <button className="btn-primary h-14 px-10 text-base">Потвърждавам абонамента</button>
          </form>
        </div>
      </>
    );

  const r = await confirmSubscription(t).catch(() => ({ status: "invalid" as const }));
  if (r.status === "ok")
    return (
      <>
        <PageIntro eyebrow="Готово" title="Абонаментът е потвърден" lead="Ето личния ви код за отстъпка. Изпратихме го и на имейла ви." />
        <div className="shell mt-8">
          <p className="neon-card inline-block px-10 py-6 font-mono text-3xl font-bold tracking-[0.25em] text-wine">{r.code}</p>
          <p className="mt-4 max-w-xl text-sm leading-6 text-ink-soft">
            −{r.percent}% от първата поръчка. Кодът е еднократен и важи до {r.endsAt.toLocaleDateString("bg-BG", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Sofia" })}. Въведете го в количката или при поръчка.
          </p>
          <Link href="/#produkt" className="btn-primary mt-8 h-14 px-10 text-base">Към играта</Link>
        </div>
      </>
    );
  return (
    <>
      <PageIntro eyebrow="Абонамент" title={r.status === "expired" ? "Линкът е изтекъл" : "Невалиден линк"} lead="Абонирайте се отново и ще ви изпратим нов линк за потвърждение." />
      <div className="shell mt-8 max-w-lg"><SubscribeForm source="confirm-retry" /></div>
    </>
  );
}
