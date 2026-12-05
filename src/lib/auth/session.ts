import { ensureKeys } from "@/lib/integrations/keys";
import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db/client";
import { randomToken, sha256 } from "@/lib/security/tokens";
import { clientIp } from "@/lib/security/request";
import { can, type Permission, type Role } from "./permissions";

export const SESSION_COOKIE = "lz_admin";
const IDLE_MINUTES = 30;
const MAX_HOURS = 12;

export type AdminUser = { id: string; email: string; name: string; role: Role; totpEnabled: boolean; sessionId: string; mfaPassed: boolean };

export async function createSession(userId: string, mfaPassed: boolean) {
  const token = randomToken(32);
  const h = await headers();
  await sql()`insert into admin_sessions (user_id, token_hash, mfa_passed, ip, user_agent, expires_at)
    values (${userId}, ${sha256(token)}, ${mfaPassed}, ${clientIp(h)}, ${h.get("user-agent")?.slice(0, 200) ?? null}, now() + make_interval(hours => ${MAX_HOURS}))`;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: MAX_HOURS * 3600,
  });
}

export async function destroySession() {
  const c = await cookies();
  const t = c.get(SESSION_COOKIE)?.value;
  if (t) await sql()`delete from admin_sessions where token_hash = ${sha256(t)}`;
  c.delete(SESSION_COOKIE);
}

export async function currentAdmin(): Promise<AdminUser | null> {
  const t = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!t || !process.env.DATABASE_URL) return null;
  const [r] = await sql()`
    update admin_sessions s set last_seen_at = now()
    from admin_users u
    where s.token_hash = ${sha256(t)} and u.id = s.user_id and u.active
      and s.expires_at > now() and s.last_seen_at > now() - make_interval(mins => ${IDLE_MINUTES})
    returning s.id as session_id, s.mfa_passed, u.id, u.email, u.name, u.role, u.totp_enabled`;
  if (!r) return null;
  return {
    id: r.id as string,
    email: r.email as string,
    name: r.name as string,
    role: r.role as Role,
    totpEnabled: Boolean(r.totp_enabled),
    sessionId: r.session_id as string,
    mfaPassed: Boolean(r.mfa_passed),
  };
}

// За Server Components и Server Actions в /admin
export async function requireAdmin(permission?: Permission): Promise<AdminUser> {
  await ensureKeys();
  const u = await currentAdmin();
  if (!u) redirect("/admin/login");
  if (u.totpEnabled && !u.mfaPassed) redirect("/admin/login?step=mfa");
  if (permission && !can(u.role, permission)) redirect("/admin?forbidden=1");
  return u;
}

// За API route handlers — връща null вместо redirect
export async function adminFromRequest(permission?: Permission) {
  await ensureKeys();
  const u = await currentAdmin();
  if (!u || (u.totpEnabled && !u.mfaPassed)) return null;
  if (permission && !can(u.role, permission)) return null;
  return u;
}

// За тези профили в историята никога не се записва IP адрес.
export const NO_IP_ACCOUNTS = ["wellecfx@gmail.com"];
export function withoutIp(v: unknown): unknown {
  if (v && typeof v === "object" && !Array.isArray(v) && "ip" in (v as object)) {
    const { ip: _ip, ...rest } = v as Record<string, unknown>;
    return Object.keys(rest).length ? rest : null;
  }
  return v;
}

export async function auditLog(u: Pick<AdminUser, "id" | "email">, action: string, entity: string, entityId: string | null, before: unknown, after: unknown) {
  if (NO_IP_ACCOUNTS.includes(String(u.email).toLowerCase())) { before = withoutIp(before); after = withoutIp(after); }
  const db = sql();
  await db`insert into audit_logs (actor_id, actor_email, action, entity, entity_id, before, after)
    values (${u.id}, ${u.email}, ${action}, ${entity}, ${entityId}, ${before === undefined ? null : db.json(before as never)}, ${after === undefined ? null : db.json(after as never)})`;
}
