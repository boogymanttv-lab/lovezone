import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PageIntro } from "@/components/shared/PageIntro";
import { unsubscribe } from "@/lib/marketing/subscribers";

export const metadata: Metadata = { title: "Отписване", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

async function doUnsub(f: FormData) {
  "use server";
  const ok = await unsubscribe(String(f.get("t") ?? ""));
  revalidatePath("/otpisvane");
  redirect(`/otpisvane?${ok ? "done=1" : "bad=1"}`);
}

export default async function UnsubPage({ searchParams }: { searchParams: Promise<{ t?: string; done?: string; bad?: string }> }) {
  const { t = "", done, bad } = await searchParams;
  if (done) return <PageIntro eyebrow="Отписване" title="Отписахме ви" lead="Повече няма да получавате имейли с идеи и оферти от нас. Писма за вашите поръчки ще продължите да получавате." />;
  if (bad || !t) return <PageIntro eyebrow="Отписване" title="Невалиден линк" lead="Ако не се отписвате успешно, пишете ни от страницата „Контакти“ и ще ви отпишем ръчно." />;
  return (
    <>
      <PageIntro eyebrow="Отписване" title="Съжаляваме, че си тръгвате" lead="Натиснете бутона, за да спрем имейлите с идеи и оферти." />
      <div className="shell mt-8">
        <form action={doUnsub}>
          <input type="hidden" name="t" value={t} />
          <button className="btn-primary h-14 px-10 text-base">Да, отпишете ме</button>
        </form>
      </div>
    </>
  );
}
