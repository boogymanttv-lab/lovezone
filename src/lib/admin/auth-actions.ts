"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db/client";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/auth/password";
import { createSession, currentAdmin, destroySession, auditLog } from "@/lib/auth/session";
import { verifyTotp } from "@/lib/auth/totp";
import { rateLimit } from "@/lib/security/rate-limit";
import { clientIp } from "@/lib/security/request";
import { safeEqual } from "@/lib/security/tokens";
import { str } from "./flash";

const fail = (msg: string, step = "") => redirect(`/admin/login?err=${encodeURIComponent(msg)}${step ? `&step=${step}` : ""}`);

export async function setupOwner(f: FormData) {
  const db = sql();
  const [{ n }] = await db`select count(*)::int as n from admin_users`;
  if (n > 0) fail("Собственикът вече е създаден");
  const token = process.env.ADMIN_SETUP_TOKEN;
  if (!token || !safeEqual(str(f, "setupToken"), token)) fail("Невалиден ключ за настройка (ADMIN_SETUP_TOKEN)", "setup");
  const email = str(f, "email").toLowerCase();
  const pw = str(f, "password");
  if (!/^\S+@\S+\.\S+$/.test(email)) fail("Невалиден имейл", "setup");
  const problem = passwordProblem(pw);
  if (problem) fail(problem, "setup");
  const [u] = await db`insert into admin_users (email, name, role, password_hash) values (${email}, ${str(f, "name") || "Собственик"}, 'owner', ${await hashPassword(pw)}) returning id`;
  await auditLog({ id: u.id as string, email }, "user.setup_owner", "admin_user", u.id as string, null, { email, role: "owner" });
  await createSession(u.id as string, true);
  redirect("/admin/account?ok=" + encodeURIComponent("Добре дошли! Препоръчваме да включите двуфакторна защита."));
}

export async function login(f: FormData) {
  const email = str(f, "email").toLowerCase();
  const pw = str(f, "password");
  const ip = clientIp(await headers());
  if (!(await rateLimit(`login:${ip}`, 10, 900)) || !(await rateLimit(`login:${email}`, 6, 900))) fail("Твърде много опити. Опитайте след 15 минути.");
  const db = sql();
  const [u] = await db`select id, email, password_hash, active, locked_until, totp_enabled from admin_users where email = ${email}`;
  // Еднакво време/съобщение при несъществуващ потребител
  const ok = u ? await verifyPassword(pw, u.password_hash as string) : (await verifyPassword(pw, "scrypt$32768$AAAAAAAAAAAAAAAAAAAAAA==$AAAA"), false);
  if (!u || !u.active || (u.locked_until && new Date(u.locked_until as string) > new Date())) fail("Грешен имейл или парола");
  if (!ok) {
    await db`update admin_users set failed_attempts = failed_attempts + 1,
      locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' else locked_until end where id = ${u.id as string}`;
    fail("Грешен имейл или парола");
  }
  await db`update admin_users set failed_attempts = 0, locked_until = null, last_login_at = now() where id = ${u.id as string}`;
  await createSession(u.id as string, !u.totp_enabled);
  await auditLog({ id: u.id as string, email }, "user.login", "admin_user", u.id as string, null, { ip });
  if (u.totp_enabled) redirect("/admin/login?step=mfa");
  redirect("/admin");
}

export async function verifyMfa(f: FormData) {
  const u = await currentAdmin();
  if (!u) fail("Сесията изтече. Влезте отново.");
  if (!(await rateLimit(`mfa:${u!.id}`, 6, 900))) fail("Твърде много опити.", "mfa");
  const [r] = await sql()`select totp_secret from admin_users where id = ${u!.id}`;
  if (!r?.totp_secret || !verifyTotp(r.totp_secret as string, str(f, "code"))) fail("Грешен код", "mfa");
  await sql()`update admin_sessions set mfa_passed = true where id = ${u!.sessionId}`;
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
