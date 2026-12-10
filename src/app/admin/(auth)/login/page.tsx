import { Logo } from "@/components/shared/Logo";
import { redirect } from "next/navigation";
import { hasDb, sql } from "@/lib/db/client";
import { currentAdmin } from "@/lib/auth/session";
import { login, setupOwner, verifyMfa } from "@/lib/admin/auth-actions";
import { Btn, Flash, Input } from "@/components/admin/ui";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ step?: string; err?: string; ok?: string }> }) {
  const sp = await searchParams;
  if (!hasDb())
    return <Shell><p className="text-sm text-ink-soft">Базата данни не е свързана. Добавете DATABASE_URL в настройките на средата и пуснете миграциите.</p></Shell>;
  const [{ n }] = await sql()`select count(*)::int as n from admin_users`;
  const u = await currentAdmin();
  if (u && (!u.totpEnabled || u.mfaPassed)) redirect("/admin");

  if (n === 0)
    return (
      <Shell title="Първоначална настройка">
        <Flash err={sp.err} />
        <p className="mb-5 text-sm text-ink-soft">Създайте акаунт на собственика. Нужен е ключът за първоначална настройка.</p>
        <form action={setupOwner} className="space-y-4">
          <Input label="Ключ за първоначална настройка" name="setupToken" type="password" required autoComplete="off" />
          <Input label="Име" name="name" required />
          <Input label="Имейл" name="email" type="email" required autoComplete="username" />
          <Input label="Парола (поне 12 символа, букви и цифри)" name="password" type="password" required minLength={12} autoComplete="new-password" />
          <Btn type="submit" className="w-full">Създай собственик</Btn>
        </form>
      </Shell>
    );

  if (sp.step === "mfa" && u)
    return (
      <Shell title="Двуфакторна проверка">
        <Flash err={sp.err} />
        <form action={verifyMfa} className="space-y-4">
          <Input label="6-цифрен код от приложението" name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoComplete="one-time-code" autoFocus />
          <Btn type="submit" className="w-full">Потвърди</Btn>
        </form>
      </Shell>
    );

  return (
    <Shell title="Вход">
      <Flash err={sp.err} ok={sp.ok} />
      <form action={login} className="space-y-4">
        <Input label="Имейл" name="email" type="email" required autoComplete="username" />
        <Input label="Парола" name="password" type="password" required autoComplete="current-password" />
        <Btn type="submit" className="w-full">Вход</Btn>
      </form>
    </Shell>
  );
}

function Shell({ title = "Админ панел", children }: { title?: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-[24px] border border-cream-line bg-cream-deep p-6 sm:p-8">
        <div className="text-[34px]"><Logo href="/admin" /></div>
        <h1 className="mb-6 mt-1 text-xs uppercase tracking-[0.2em] text-ink-mute">{title}</h1>
        {children}
      </div>
    </main>
  );
}
