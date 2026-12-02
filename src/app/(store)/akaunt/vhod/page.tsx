import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageIntro } from "@/components/shared/PageIntro";
import { currentAccount } from "@/lib/account";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Вход", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ bad?: string }> }) {
  if (await currentAccount()) redirect("/akaunt");
  const { bad } = await searchParams;
  return (
    <>
      <PageIntro eyebrow="Акаунт" title="Вход без парола" lead={bad ? "Линкът е невалиден или е изтекъл. Поискайте нов." : "Въведете имейла си и ще ви изпратим линк за вход. Ако нямате акаунт, ще бъде създаден автоматично."} />
      <div className="shell mt-8 max-w-md pb-16">
        <LoginForm />
        <p className="mt-4 text-xs text-ink-mute">Поръчка можете да направите и без акаунт.</p>
      </div>
    </>
  );
}
