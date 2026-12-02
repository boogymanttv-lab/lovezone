import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PageIntro } from "@/components/shared/PageIntro";
import { unsubscribe } from "@/lib/marketing/subscribers";
import { optOut } from "@/lib/marketing/automation";

export const metadata: Metadata = { title: "Отписване", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

async function doUnsub(f: FormData) {
  "use server";
  const e = String(f.get("e") ?? "");
  const ok = e ? await optOut(e, String(f.get("s") ?? "")) : await unsubscribe(String(f.get("t") ?? ""));
  revalidatePath("/otpisvane");
  redirect(`/otpisvane?${ok ? "done=1" : "bad=1"}`);
}

export default async function UnsubPage({ searchParams }: { searchParams: Promise<{ t?: string; e?: string; s?: string; done?: string; bad?: string }> }) {
  const { t = "", e = "", s = "", done, bad } = await searchParams;
  if (done) return <PageIntro eyebrow="Отписване" title="Отписахме ви" lead="Повече няма да получавате от нас имейли с идеи, напомняния и покани за отзив. Писма за вашите поръчки ще продължите да получавате." />;
  if (bad || (!t && !e)) return <PageIntro eyebrow="Отписване" title="Невалиден линк" lead="Ако не се отписвате успешно, пишете ни от страницата „Контакти“ и ще ви отпишем ръчно." />;
  return (
    <>
      <PageIntro eyebrow="Отписване" title="Съжаляваме, че си тръгвате" lead="Натиснете бутона, за да спрем имейлите с идеи и оферти." />
      <div className="shell mt-8">
        <form action={doUnsub}>
          <input type="hidden" name="t" value={t} />
          <input type="hidden" name="e" value={e} />
          <input type="hidden" name="s" value={s} />
          <button className="btn-primary h-14 px-10 text-base">Да, отпишете ме</button>
        </form>
      </div>
    </>
  );
}
