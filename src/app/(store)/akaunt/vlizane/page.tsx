import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageIntro } from "@/components/shared/PageIntro";
import { consumeLink, setSessionCookie } from "@/lib/account";

export const metadata: Metadata = { title: "Вход", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Линкът се изразходва само с натискане на бутона (за да не го „изяде“ антивирусът на пощата)
async function enter(f: FormData) {
  "use server";
  const session = await consumeLink(String(f.get("t") ?? ""));
  if (!session) redirect("/akaunt/vhod?bad=1");
  await setSessionCookie(session);
  redirect("/akaunt");
}

export default async function EnterPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  if (!t) redirect("/akaunt/vhod");
  return (
    <>
      <PageIntro eyebrow="Акаунт" title="Влизане" lead="Натиснете бутона, за да влезете в акаунта си." />
      <div className="shell mt-8 pb-16">
        <form action={enter}>
          <input type="hidden" name="t" value={t} />
          <button className="btn-primary h-14 px-10 text-base">Вход</button>
        </form>
      </div>
    </>
  );
}
