import QRCode from "qrcode";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/auth/password";
import { newTotpSecret, otpauthUrl, verifyTotp } from "@/lib/auth/totp";
import { back, str } from "@/lib/admin/flash";
import { Btn, Card, Flash, Input, PageHead } from "@/components/admin/ui";

const P = "/admin/account";

async function changePassword(f: FormData) {
  "use server";
  const u = await requireAdmin();
  const [r] = await sql()`select password_hash from admin_users where id = ${u.id}`;
  if (!(await verifyPassword(str(f, "current"), r.password_hash as string))) back(P, { err: "Текущата парола е грешна" });
  const problem = passwordProblem(str(f, "next"));
  if (problem) back(P, { err: problem });
  if (str(f, "next") !== str(f, "confirm")) back(P, { err: "Паролите не съвпадат" });
  await sql()`update admin_users set password_hash = ${await hashPassword(str(f, "next"))} where id = ${u.id}`;
  await sql()`delete from admin_sessions where user_id = ${u.id} and id <> ${u.sessionId}`;
  await auditLog(u, "user.change_password", "admin_user", u.id, null, null);
  back(P, { ok: "Паролата е сменена. Другите сесии са прекратени." });
}

async function startMfa() {
  "use server";
  const u = await requireAdmin();
  await sql()`update admin_users set totp_secret = ${newTotpSecret()}, totp_enabled = false where id = ${u.id}`;
  revalidatePath(P);
  back(P, {});
}

async function confirmMfa(f: FormData) {
  "use server";
  const u = await requireAdmin();
  const [r] = await sql()`select totp_secret from admin_users where id = ${u.id}`;
  if (!r.totp_secret || !verifyTotp(r.totp_secret as string, str(f, "code"))) back(P, { err: "Грешен код — опитайте пак" });
  await sql()`update admin_users set totp_enabled = true where id = ${u.id}`;
  await sql()`update admin_sessions set mfa_passed = true where id = ${u.sessionId}`;
  await auditLog(u, "user.enable_mfa", "admin_user", u.id, null, null);
  back(P, { ok: "Двуфакторната защита е включена" });
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const u = await requireAdmin();
  const sp = await searchParams;
  const [r] = await sql()`select totp_secret, totp_enabled from admin_users where id = ${u.id}`;
  const pending = r.totp_secret && !r.totp_enabled;
  const qr = pending ? await QRCode.toDataURL(otpauthUrl(r.totp_secret as string, u.email), { margin: 1, width: 200 }) : null;
  return (
    <>
      <PageHead title="Профил" sub={u.email} />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Смяна на парола">
          <form action={changePassword} className="space-y-3">
            <Input label="Текуща парола" name="current" type="password" required autoComplete="current-password" />
            <Input label="Нова парола (поне 12 символа)" name="next" type="password" required minLength={12} autoComplete="new-password" />
            <Input label="Повторете новата парола" name="confirm" type="password" required autoComplete="new-password" />
            <Btn>Смени</Btn>
          </form>
        </Card>
        <Card title="Двуфакторна защита (2FA)">
          {r.totp_enabled ? (
            <p className="text-sm">Включена ✓. При вход се изисква код от приложението.</p>
          ) : pending ? (
            <div className="space-y-4 text-sm">
              <p>1. Сканирайте кода с Google Authenticator, Authy или 1Password.</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr!} alt="QR код за двуфакторна защита" width={200} height={200} />
              <p className="text-xs text-ink-mute">Или въведете ръчно: <code className="break-all">{r.totp_secret as string}</code></p>
              <form action={confirmMfa} className="flex items-end gap-2">
                <Input label="2. Въведете 6-цифрения код" name="code" inputMode="numeric" maxLength={6} required />
                <Btn>Потвърди</Btn>
              </form>
            </div>
          ) : (
            <form action={startMfa} className="space-y-3">
              <p className="text-sm text-ink-soft">Силно препоръчително за собственика и администраторите.</p>
              <Btn>Включи 2FA</Btn>
            </form>
          )}
        </Card>
      </div>
    </>
  );
}
