import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { hashPassword, passwordProblem } from "@/lib/auth/password";
import { roleLabel, type Role } from "@/lib/auth/permissions";
import { back, str } from "@/lib/admin/flash";
import { randomToken } from "@/lib/security/tokens";
import { Badge, Btn, Card, Flash, Input, PageHead, Select, Table, fmtDate, td } from "@/components/admin/ui";

const ROLES: Role[] = ["owner", "admin", "operator", "fulfillment"];
const P = "/admin/users";

async function createUser(f: FormData) {
  "use server";
  const u = await requireAdmin("users.manage");
  const email = str(f, "email").toLowerCase();
  const role = str(f, "role") as Role;
  if (!/^\S+@\S+\.\S+$/.test(email) || !ROLES.includes(role)) back(P, { err: "Невалиден имейл или роля" });
  // Временна парола — показва се веднъж; потребителят я сменя в „Профил“
  const temp = randomToken(12);
  try {
    const [r] = await sql()`insert into admin_users (email, name, role, password_hash) values (${email}, ${str(f, "name") || email}, ${role}, ${await hashPassword(temp)}) returning id`;
    await auditLog(u, "user.create", "admin_user", r.id as string, null, { email, role });
  } catch (e) {
    if ((e as { code?: string }).code === "23505") back(P, { err: "Потребител с този имейл вече съществува" });
    throw e;
  }
  revalidatePath(P);
  back(P, { ok: `Създаден. Временна парола (покажете я само на потребителя): ${temp}` });
}

async function updateUser(f: FormData) {
  "use server";
  const u = await requireAdmin("users.manage");
  const id = str(f, "id");
  const op = str(f, "op");
  const db = sql();
  if (id === u.id && op !== "role") back(P, { err: "Не можете да деактивирате себе си" });
  const [before] = await db`select role, active from admin_users where id = ${id}`;
  if (op === "role") {
    const role = str(f, "role") as Role;
    if (!ROLES.includes(role)) back(P, { err: "Невалидна роля" });
    if (before.role === "owner" && role !== "owner") {
      const [{ n }] = await db`select count(*)::int as n from admin_users where role = 'owner' and active`;
      if (n <= 1) back(P, { err: "Трябва да остане поне един собственик" });
    }
    await db`update admin_users set role = ${role} where id = ${id}`;
  } else if (op === "toggle") {
    await db`update admin_users set active = not active where id = ${id}`;
    await db`delete from admin_sessions where user_id = ${id}`;
  } else if (op === "reset") {
    const temp = randomToken(12);
    await db`update admin_users set password_hash = ${await hashPassword(temp)}, failed_attempts = 0, locked_until = null where id = ${id}`;
    await db`delete from admin_sessions where user_id = ${id}`;
    await auditLog(u, "user.reset_password", "admin_user", id, null, null);
    back(P, { ok: `Нова временна парола: ${temp}` });
  } else if (op === "mfa_reset") {
    await db`update admin_users set totp_enabled = false, totp_secret = null where id = ${id}`;
  }
  await auditLog(u, `user.${op}`, "admin_user", id, before, { role: str(f, "role") || undefined });
  revalidatePath(P);
  back(P, { ok: "Запазено" });
}

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("users.manage");
  const sp = await searchParams;
  const users = await sql()`select * from admin_users order by created_at`;
  void passwordProblem;
  return (
    <>
      <PageHead title="Потребители и роли" />
      <Flash ok={sp.ok} err={sp.err} />
      <Card title="Нов потребител" className="mb-6">
        <form action={createUser} className="grid gap-3 sm:grid-cols-4 sm:items-end">
          <Input label="Име" name="name" />
          <Input label="Имейл" name="email" type="email" required />
          <Select label="Роля" name="role" defaultValue="operator">{ROLES.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}</Select>
          <Btn>Създай</Btn>
        </form>
        <p className="mt-3 text-xs text-ink-mute">Собственик — всичко. Администратор — продукти, поръчки, съдържание, промоции (без потребители, интеграции и възстановявания). Оператор — обработка на поръчки. Склад — товарителници и наличност.</p>
      </Card>
      <Table head={["Потребител", "Роля", "2FA", "Последен вход", "Статус", ""]}>
        {users.map((x) => (
          <tr key={x.id as string}>
            <td className={td}>{x.name as string}<span className="block text-xs text-ink-mute">{x.email as string}</span></td>
            <td className={td}>
              <form action={updateUser} className="flex items-center gap-2 max-md:justify-end">
                <input type="hidden" name="id" value={x.id as string} /><input type="hidden" name="op" value="role" />
                <select name="role" defaultValue={x.role as string} className="h-8 rounded-soft border border-cream-line px-2 text-xs">{ROLES.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}</select>
                <button className="shrink-0 text-xs underline">ОК</button>
              </form>
            </td>
            <td className={td}>{x.totp_enabled ? <Badge tone="green">Вкл.</Badge> : <Badge>Изкл.</Badge>}</td>
            <td className={`${td} text-xs`}>{x.last_login_at ? fmtDate(x.last_login_at as string) : "—"}</td>
            <td className={td}><Badge tone={x.active ? "green" : "gray"}>{x.active ? "Активен" : "Деактивиран"}</Badge></td>
            <td className={td}>
              <div className="flex flex-wrap gap-3">
                {(["toggle", "reset", "mfa_reset"] as const).map((op) => (
                  <form key={op} action={updateUser}>
                    <input type="hidden" name="id" value={x.id as string} /><input type="hidden" name="op" value={op} />
                    <button className="text-xs underline">{op === "toggle" ? (x.active ? "Деактивирай" : "Активирай") : op === "reset" ? "Нова парола" : "Нулирай 2FA"}</button>
                  </form>
                ))}
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
