import "server-only";
import { createHash } from "crypto";
import { sql } from "@/lib/db/client";
import { friendlyCode, randomToken, sha256 } from "@/lib/security/tokens";
import { siteUrl } from "@/lib/seo/site-url";
import { loadSettings } from "@/lib/content/store";
import { sendEmail } from "@/lib/email/send";
import { SUB_CONSENT_TEXT, SUB_CONSENT_VERSION, SUB_DISCOUNT_DAYS, SUB_DISCOUNT_PERCENT } from "./consent";
import { ensureMarketingTables } from "./schema";
import { subscribeConfirmEmail, subscribeWelcomeEmail, unsubscribeUrl } from "@/lib/email/marketing";

export const normalizeEmail = (v: string) => v.trim().toLowerCase();
export const isEmail = (v: string) => v.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

const ipHash = (ip: string) => createHash("sha256").update(`${ip}|${process.env.APP_SECRET ?? ""}`).digest("hex");

async function ctx() {
  const s = await loadSettings();
  return { siteUrl: siteUrl(), companyLine: s.company.legalName, contactLine: s.contact.email ?? "" };
}

export type SubscribeResult = { ok: true; sent: boolean } | { ok: false; error: string };

// Записва заявка за абонамент (чака потвърждение по имейл). Не издава дали адресът вече е записан.
export async function subscribe(rawEmail: string, source: string, ip: string): Promise<SubscribeResult> {
  const email = normalizeEmail(rawEmail);
  if (!isEmail(email)) return { ok: false, error: "Въведете валиден имейл" };
  await ensureMarketingTables();
  const db = sql();
  const [row] = await db`select id, status, updated_at from subscribers where email = ${email}`;
  if (row?.status === "active") return { ok: true, sent: false };
  // Без повторно писмо по-често от веднъж на 2 минути
  if (row?.status === "pending" && Date.now() - new Date(row.updated_at as string).getTime() < 120_000) return { ok: true, sent: false };

  const token = randomToken(24);
  const expires = new Date(Date.now() + 3 * 24 * 3600 * 1000);
  const src = source.slice(0, 40) || "popup";
  if (row) {
    await db`update subscribers set status = 'pending', source = ${src}, consent_version = ${SUB_CONSENT_VERSION}, consent_text = ${SUB_CONSENT_TEXT},
      consent_at = now(), consent_ip_hash = ${ipHash(ip)}, confirm_token_hash = ${sha256(token)}, confirm_expires_at = ${expires}, unsubscribed_at = null
      where id = ${row.id as string}`;
  } else {
    await db`insert into subscribers (email, source, consent_version, consent_text, consent_ip_hash, confirm_token_hash, confirm_expires_at, unsub_token)
      values (${email}, ${src}, ${SUB_CONSENT_VERSION}, ${SUB_CONSENT_TEXT}, ${ipHash(ip)}, ${sha256(token)}, ${expires}, ${randomToken(18)})`;
  }
  const m = subscribeConfirmEmail(await ctx(), `${siteUrl()}/abonament/potvrdi?t=${token}`);
  const sent = await sendEmail({ to: email, subject: m.subject, html: m.html, template: "subscribe_confirm" });
  return { ok: true, sent };
}

export type ConfirmResult =
  | { status: "ok"; code: string; endsAt: Date; percent: number }
  | { status: "expired" }
  | { status: "invalid" };

// Потвърждава абонамента и издава личен код за отстъпка (само веднъж на абонат).
export async function confirmSubscription(token: string): Promise<ConfirmResult> {
  if (!token || token.length > 80) return { status: "invalid" };
  await ensureMarketingTables();
  const db = sql();
  const [s] = await db`select * from subscribers where confirm_token_hash = ${sha256(token)}`;
  if (!s || s.status === "unsubscribed") return { status: "invalid" };
  if (s.status === "active" && s.discount_code) {
    const [d] = await db`select ends_at from discount_codes where code = ${s.discount_code as string}`;
    return { status: "ok", code: s.discount_code as string, endsAt: new Date((d?.ends_at as string) ?? Date.now()), percent: SUB_DISCOUNT_PERCENT };
  }
  if (s.confirm_expires_at && new Date(s.confirm_expires_at as string).getTime() < Date.now()) return { status: "expired" };

  const endsAt = new Date(Date.now() + SUB_DISCOUNT_DAYS * 24 * 3600 * 1000);
  let code = "";
  for (let i = 0; i < 5 && !code; i++) {
    const c = friendlyCode("LZ", 6);
    const r = await db`insert into discount_codes (code, kind, value, ends_at, usage_limit, note)
      values (${c}, 'percent', ${SUB_DISCOUNT_PERCENT}, ${endsAt}, 1, 'Абонамент') on conflict (code) do nothing returning code`;
    if (r.length) code = c;
  }
  if (!code) throw new Error("Не успяхме да създадем код");
  await db`update subscribers set status = 'active', confirmed_at = now(), discount_code = ${code} where id = ${s.id as string}`;

  const m = subscribeWelcomeEmail(await ctx(), { code, percent: SUB_DISCOUNT_PERCENT, endsAt, unsubscribeUrl: unsubscribeUrl(s.unsub_token as string) });
  await sendEmail({
    to: s.email as string, subject: m.subject, html: m.html, template: "subscribe_welcome",
    headers: listUnsubHeaders(s.unsub_token as string),
  });
  return { status: "ok", code, endsAt, percent: SUB_DISCOUNT_PERCENT };
}

export function listUnsubHeaders(unsubToken: string) {
  return { "List-Unsubscribe": `<${siteUrl()}/api/unsubscribe?t=${unsubToken}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
}

export async function unsubscribe(token: string): Promise<boolean> {
  if (!token || token.length > 80) return false;
  await ensureMarketingTables();
  const db = sql();
  const r = await db`update subscribers set status = 'unsubscribed', unsubscribed_at = coalesce(unsubscribed_at, now())
    where unsub_token = ${token} returning id`;
  if (r.length) await db`update email_queue set status = 'cancelled' where subscriber_id = ${r[0].id as string} and status in ('pending','sending') and marketing`;
  return r.length > 0;
}

export async function subscriberStats() {
  await ensureMarketingTables();
  const rows = await sql()`select status, count(*)::int as n from subscribers group by status`;
  const by = Object.fromEntries(rows.map((r) => [r.status as string, r.n as number]));
  return { active: by.active ?? 0, pending: by.pending ?? 0, unsubscribed: by.unsubscribed ?? 0 };
}
