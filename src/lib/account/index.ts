import "server-only";
import { cookies } from "next/headers";
import { sql } from "@/lib/db/client";
import { randomToken, sha256 } from "@/lib/security/tokens";
import { orderToken } from "@/lib/security/secret";
import { siteUrl } from "@/lib/seo/site-url";
import { sendEmail } from "@/lib/email/send";
import { accountLoginEmail } from "@/lib/email/marketing";
import { emailCtx } from "@/lib/marketing/ctx";
import { isEmail, normalizeEmail } from "@/lib/marketing/subscribers";
import { ensureMarketingTables } from "@/lib/marketing/schema";
import { ensureAccountTables } from "./schema";

export const ACCOUNT_COOKIE = "lz_acc";
const LINK_MINUTES = 20;
const SESSION_DAYS = 30;

export type Account = { id: string; email: string; firstName: string; lastName: string; phone: string };
export type Address = { id: string; carrier: "econt" | "speedy"; deliveryType: "office" | "address"; officeCode: string; officeName: string; city: string; postcode: string; address: string; addressNote: string };

// Винаги връща ok (без да издава дали адресът има акаунт). Най-много 5 линка на час на адрес.
export async function requestLogin(rawEmail: string): Promise<{ ok: boolean; error?: string }> {
  const email = normalizeEmail(rawEmail);
  if (!isEmail(email)) return { ok: false, error: "Въведете валиден имейл" };
  await ensureAccountTables();
  const db = sql();
  const [{ n }] = await db`select count(*)::int n from account_links where email = ${email} and created_at > now() - interval '1 hour'`;
  if (n >= 5) return { ok: true };
  const token = randomToken(32);
  await db`insert into account_links (token_hash, email, expires_at) values (${sha256(token)}, ${email}, now() + make_interval(mins => ${LINK_MINUTES}))`;
  const m = accountLoginEmail(await emailCtx(), `${siteUrl()}/akaunt/vlizane?t=${token}`);
  await sendEmail({ to: email, subject: m.subject, html: m.html, template: "account_login" });
  return { ok: true };
}

// Изразходва линка (еднократно), създава акаунта при първи вход и връща токен на сесия
export async function consumeLink(token: string): Promise<string | null> {
  if (!token || token.length > 80) return null;
  await ensureAccountTables();
  const db = sql();
  const [l] = await db`update account_links set used_at = now() where token_hash = ${sha256(token)} and used_at is null and expires_at > now() returning email`;
  if (!l) return null;
  const email = l.email as string;
  const [a] = await db`insert into accounts (email, last_login_at) values (${email}, now())
    on conflict (email) do update set last_login_at = now() returning id`;
  const session = randomToken(32);
  await db`insert into account_sessions (token_hash, account_id, expires_at) values (${sha256(session)}, ${a.id as string}, now() + make_interval(days => ${SESSION_DAYS}))`;
  return session;
}

export async function setSessionCookie(session: string) {
  (await cookies()).set(ACCOUNT_COOKIE, session, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400 });
}

export async function currentAccount(): Promise<Account | null> {
  const t = (await cookies()).get(ACCOUNT_COOKIE)?.value;
  if (!t || !process.env.DATABASE_URL) return null;
  try {
    await ensureAccountTables();
    const [r] = await sql()`select a.id, a.email, a.first_name, a.last_name, a.phone from account_sessions s join accounts a on a.id = s.account_id
      where s.token_hash = ${sha256(t)} and s.expires_at > now()`;
    return r ? { id: r.id as string, email: r.email as string, firstName: r.first_name as string, lastName: r.last_name as string, phone: r.phone as string } : null;
  } catch {
    return null;
  }
}

export async function logout() {
  const c = await cookies();
  const t = c.get(ACCOUNT_COOKIE)?.value;
  if (t) await sql()`delete from account_sessions where token_hash = ${sha256(t)}`;
  c.delete(ACCOUNT_COOKIE);
}

export async function saveProfile(id: string, p: { firstName: string; lastName: string; phone: string }) {
  await sql()`update accounts set first_name = ${p.firstName.trim().slice(0, 60)}, last_name = ${p.lastName.trim().slice(0, 60)}, phone = ${p.phone.trim().slice(0, 30)} where id = ${id}`;
}

const rowToAddress = (r: Record<string, unknown>): Address => ({
  id: r.id as string, carrier: r.carrier as Address["carrier"], deliveryType: r.delivery_type as Address["deliveryType"],
  officeCode: r.office_code as string, officeName: r.office_name as string, city: r.city as string,
  postcode: r.postcode as string, address: r.address as string, addressNote: r.address_note as string,
});

export async function listAddresses(id: string): Promise<Address[]> {
  const rows = await sql()`select * from account_addresses where account_id = ${id} order by created_at desc limit 10`;
  return rows.map(rowToAddress);
}

// Добавя адрес (до 10); пропуска дубликат
export async function addAddress(id: string, a: Omit<Address, "id">): Promise<boolean> {
  if (!["econt", "speedy"].includes(a.carrier) || !["office", "address"].includes(a.deliveryType)) return false;
  const v = {
    office_code: a.officeCode.slice(0, 40), office_name: a.officeName.slice(0, 200), city: a.city.slice(0, 80),
    postcode: a.postcode.slice(0, 10), address: a.address.slice(0, 200), address_note: a.addressNote.slice(0, 200),
  };
  if (a.deliveryType === "office" ? !v.office_name : !(v.city && v.address)) return false;
  const db = sql();
  const dup = await db`select 1 from account_addresses where account_id = ${id} and carrier = ${a.carrier} and delivery_type = ${a.deliveryType}
    and office_code = ${v.office_code} and city = ${v.city} and address = ${v.address}`;
  if (dup.length) return true;
  const [{ n }] = await db`select count(*)::int n from account_addresses where account_id = ${id}`;
  if (n >= 10) return false;
  await db`insert into account_addresses (account_id, carrier, delivery_type, office_code, office_name, city, postcode, address, address_note)
    values (${id}, ${a.carrier}, ${a.deliveryType}, ${v.office_code}, ${v.office_name}, ${v.city}, ${v.postcode}, ${v.address}, ${v.address_note})`;
  return true;
}

export async function removeAddress(id: string, addressId: string) {
  await sql()`delete from account_addresses where id = ${addressId} and account_id = ${id}`;
}

export type AccountOrder = {
  number: string; status: string; totalMinor: number; createdAt: Date; trackToken: string;
  items: { code: string; title: string; quantity: number }[];
};

// Поръчките с потвърдения имейл на акаунта
export async function listOrders(email: string): Promise<AccountOrder[]> {
  const db = sql();
  const rows = await db`select id, number, order_status, total_minor, created_at from orders where lower(customer->>'email') = ${email} order by created_at desc limit 50`;
  if (!rows.length) return [];
  const items = await db`select order_id, offer_code, title, quantity from order_items where order_id in ${db(rows.map((r) => r.id as string))}`;
  return rows.map((r) => ({
    number: r.number as string, status: r.order_status as string, totalMinor: r.total_minor as number, createdAt: r.created_at as Date,
    trackToken: orderToken(r.id as string),
    items: items.filter((i) => i.order_id === r.id).map((i) => ({ code: i.offer_code as string, title: i.title as string, quantity: i.quantity as number })),
  }));
}

export async function subscriptionStatus(email: string): Promise<{ status: "active" | "pending" | "unsubscribed" | "none"; unsubToken?: string }> {
  await ensureMarketingTables();
  const [s] = await sql()`select status, unsub_token from subscribers where email = ${email}`;
  return s ? { status: s.status as "active" | "pending" | "unsubscribed", unsubToken: s.unsub_token as string } : { status: "none" };
}

// Пълно изтриване на данните в акаунта. Поръчките се пазят по закон (счетоводство) — не се трият.
export async function deleteAccount(a: Account) {
  const db = sql();
  await ensureMarketingTables();
  await db`delete from account_links where email = ${a.email}`;
  await db`delete from accounts where id = ${a.id}`; // сесии и адреси се трият каскадно
  await db`delete from subscribers where email = ${a.email}`;
  await db`delete from abandoned_carts where email = ${a.email}`;
  (await cookies()).delete(ACCOUNT_COOKIE);
}
