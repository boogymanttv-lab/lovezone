import type { Metadata } from "next";
import { PageIntro } from "@/components/shared/PageIntro";
import { reviewContext } from "@/lib/marketing/automation";
import { ReviewForm } from "./ReviewForm";

export const metadata: Metadata = { title: "Вашият отзив", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  const ctx = await reviewContext(t);
  if (!ctx) return <PageIntro eyebrow="Отзив" title="Невалидна връзка" lead="Връзката е невалидна или поръчката още не е отбелязана като доставена." />;
  if (ctx.done) return <PageIntro eyebrow="Отзив" title="Благодарим ви!" lead="Вече получихме вашия отзив за тази поръчка." />;
  return (
    <>
      <PageIntro eyebrow="Отзив" title="Как мина вечерта?" lead="Споделете честно мнение. Ще го публикуваме само с вашето разрешение и след преглед от нас." />
      <div className="shell mt-8 max-w-xl pb-16">
        <ReviewForm token={t} firstName={ctx.firstName} />
      </div>
    </>
  );
}
