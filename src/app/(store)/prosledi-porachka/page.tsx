import { Suspense } from "react";
import { TrackForm } from "@/components/shared/TrackForm";
import { PageIntro } from "@/components/shared/PageIntro";
import { buildMeta } from "@/lib/seo";

export const generateMetadata = () =>
  buildMeta({
    title: "Проследяване на поръчка — статус на пратката | LoveZone",
    description: "Проверете статуса на поръчката си от LoveZone с номер на поръчка и телефон или имейл. Виждате етапа, куриера и номера на товарителницата.",
    path: "/prosledi-porachka",
  });

export default function TrackPage() {
  return (
    <>
      <PageIntro eyebrow="След покупката" title={<>Къде е <span className="italic text-wine">моята поръчка?</span></>} lead="Въведете номера на поръчката и телефона или имейла, с които поръчахте. Ако сте отворили линка от имейла, нужен е само телефонът или имейлът." />
      <div className="shell mt-10 max-w-3xl md:mx-0">
        <Suspense><TrackForm /></Suspense>
      </div>
    </>
  );
}
