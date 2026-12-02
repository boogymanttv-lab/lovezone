import "server-only";
import { sql } from "@/lib/db/client";
import { allOffers, loadSettings, getStore } from "@/lib/content/store";
import { buildItems, PricingError, type CartLine } from "@/lib/pricing";
import { friendlyCode, randomToken } from "@/lib/security/tokens";
import { hmac, orderToken } from "@/lib/security/secret";
import { siteUrl } from "@/lib/seo/site-url";
import { cartReminderEmail, reviewRequestEmail } from "@/lib/email/marketing";
import { ensureMarketingTables } from "./schema";
import { emailCtx } from "./ctx";
import { isEmail, normalizeEmail } from "./subscribers";

export const CART_CONSENT_TEXT = "Искам да получа напомняне по имейл, ако не завърша поръчката.";

// ───── Отказване от напомняния (подписана връзка — без вход и без токен в базата) ─────
const sig = (email: string) => hmac(`optout:${email}`).slice(0, 32);
const b64 = (s: string) => Buffer.from(s).toString("base64url");
export const optoutUrl = (email: string) => `${siteUrl()}/otpisvane?e=${b64(email)}&s=${sig(email)}`;
export const optoutHeaders = (email: string) => ({
  "List-Unsubscribe": `<${siteUrl()}/api/unsubscribe?e=${b64(email)}&s=${sig(email)}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

export async function isOptedOut(email: string) {
  await ensureMarketingTables();
  return (await sql()`select 1 from email_optouts where email = ${email}`).length > 0;
}

// Спира напомнянията и поканите за отзив към този адрес
export async function optOut(emailB64: string, signature: string): Promise<boolean> {
  let email = "";
  try {
    email = normalizeEmail(Buffer.from(emailB64, "base64url").toString("utf8"));
  } catch {
    return false;
  }
  if (!isEmail(email) || signature !== sig(email)) return false;
  await ensureMarketingTables();
  const db = sql();
  await db`insert into email_optouts (email) values (${email}) on conflict do nothing`;
  await db`update abandoned_carts set status = 'stopped' where email = ${email} and status = 'open'`;
  await db`update email_queue set status = 'cancelled' where to_email = ${email} and status in ('pending','sending') and (template like 'cart\\_%' or template = 'review_request')`;
  return true;
}

// ───── Изоставена количка ─────
export type CaptureResult = { ok: true; scheduled: boolean } | { ok: false; error: string };

export async function captureCart(rawEmail: string, rawLines: CartLine[]): Promise<CaptureResult> {
  const email = normalizeEmail(rawEmail);
  if (!isEmail(email)) return { ok: false, error: "Невалиден имейл" };
  const store = await getStore();
  const auto = store.settings.automation;
  if (!auto.cartEnabled) return { ok: true, scheduled: false };
  let items;
  try {
    items = buildItems(Array.isArray(rawLines) ? rawLines.slice(0, 10).map((l) => ({ code: String(l.code), qty: Number(l.qty) })) : [], allOffers(store));
  } catch (e) {
    return { ok: false, error: e instanceof PricingError ? e.message : "Невалидна количка" };
  }
  await ensureMarketingTables();
  if (await isOptedOut(email)) return { ok: true, scheduled: false };
  const db = sql();
  const lines = items.map((i) => ({ code: i.offer.code, qty: i.qty })).sort((a, b) => a.code.localeCompare(b.code));
  const total = items.reduce((s, i) => s + i.lineMinor, 0);
  const [open] = await db`select id, lines from abandoned_carts where email = ${email} and status = 'open'`;
  if (open && JSON.stringify(open.lines) === JSON.stringify(lines)) return { ok: true, scheduled: true }; // същата количка — нищо ново

  let cartId: string;
  let token: string;
  if (open) {
    cartId = open.id as string;
    await db`update email_queue set status = 'cancelled' where cart_id = ${cartId} and status in ('pending','sending')`;
    const [r] = await db`update abandoned_carts set lines = ${db.json(lines as never)}, total_minor = ${total} where id = ${cartId} returning recover_token`;
    token = r.recover_token as string;
  } else {
    token = randomToken(24);
    const [r] = await db`insert into abandoned_carts (email, lines, total_minor, recover_token, consent_text)
      values (${email}, ${db.json(lines as never)}, ${total}, ${token}, ${CART_CONSENT_TEXT}) returning id`;
    cartId = r.id as string;
  }

  // Личен еднократен код за третото писмо (ако е включен)
  const delays = auto.cartDelaysHours;
  let code: { value: string; percent: number; endsAt: Date } | null = null;
  if (auto.cartDiscountPercent > 0) {
    const endsAt = new Date(Date.now() + (delays[2] + 7 * 24) * 3600 * 1000);
    for (let i = 0; i < 5 && !code; i++) {
      const c = friendlyCode("LZ", 6);
      const r = await db`insert into discount_codes (code, kind, value, ends_at, usage_limit, note)
        values (${c}, 'percent', ${auto.cartDiscountPercent}, ${endsAt}, 1, 'Изоставена количка') on conflict (code) do nothing returning code`;
      if (r.length) code = { value: c, percent: auto.cartDiscountPercent, endsAt };
    }
  }
  const ctx = await emailCtx();
  const recoverUrl = `${siteUrl()}/porachka/vazstanovi?t=${token}`;
  const view = items.map((i) => ({ title: i.offer.title, qty: i.qty, lineMinor: i.lineMinor }));
  for (const step of [1, 2, 3] as const) {
    const m = cartReminderEmail(ctx, { step, items: view, totalMinor: total, recoverUrl, optoutUrl: optoutUrl(email), code });
    await db`insert into email_queue (to_email, template, subject, html, marketing, send_after, cart_id)
      values (${email}, ${"cart_" + step}, ${m.subject}, ${m.html}, false, ${new Date(Date.now() + delays[step - 1] * 3600 * 1000)}, ${cartId})`;
  }
  return { ok: true, scheduled: true };
}

export async function cartByToken(token: string): Promise<CartLine[] | null> {
  if (!token || token.length > 60) return null;
  await ensureMarketingTables();
  const [c] = await sql()`select lines, status from abandoned_carts where recover_token = ${token}`;
  return c && c.status !== "stopped" ? (c.lines as CartLine[]) : null;
}

// Поръчка с този имейл = количката е завършена; чакащите напомняния се отменят
export async function markCartRecovered(email: string | null | undefined) {
  if (!email) return;
  try {
    await ensureMarketingTables();
    const e = normalizeEmail(email);
    const db = sql();
    const rows = await db`update abandoned_carts set status = 'recovered' where email = ${e} and status = 'open' returning id`;
    if (rows.length) await db`update email_queue set status = 'cancelled' where cart_id in ${db(rows.map((r) => r.id as string))} and status in ('pending','sending')`;
  } catch (e) {
    console.error("[cart-recover]", (e as Error).message);
  }
}

// ───── Покана за отзив ─────
export async function scheduleReviewRequest(orderId: string) {
  try {
    const auto = (await loadSettings()).automation;
    if (!auto.reviewEnabled) return;
    await ensureMarketingTables();
    const db = sql();
    const [o] = await db`select customer from orders where id = ${orderId}`;
    const customer = o?.customer as { email?: string | null; firstName?: string } | undefined;
    const email = customer?.email ? normalizeEmail(customer.email) : "";
    if (!email || !isEmail(email) || (await isOptedOut(email))) return;
    if ((await db`select 1 from reviews where order_id = ${orderId}`).length) return;
    if ((await db`select 1 from email_queue where order_id = ${orderId} and template = 'review_request'`).length) return;
    const m = reviewRequestEmail(await emailCtx(), {
      firstName: customer?.firstName || "Здравейте",
      reviewUrl: `${siteUrl()}/otziv?t=${orderToken(orderId)}`,
      optoutUrl: optoutUrl(email),
    });
    await db`insert into email_queue (to_email, template, subject, html, marketing, send_after, order_id)
      values (${email}, 'review_request', ${m.subject}, ${m.html}, false, ${new Date(Date.now() + auto.reviewDelayDays * 24 * 3600 * 1000)}, ${orderId})`;
  } catch (e) {
    console.error("[review-request]", (e as Error).message);
  }
}

// ───── Отзив от клиент (чрез връзката от имейла; влиза „чакащ“ и се одобрява от админ) ─────
export type ReviewInput = { token: string; rating: number; title: string; body: string; author: string; city?: string; permission: boolean };

export async function reviewContext(token: string) {
  if (!token || token.length > 80) return null;
  const { loadOrder } = await import("@/lib/orders/repo");
  const { sha256 } = await import("@/lib/security/tokens");
  await ensureMarketingTables();
  const db = sql();
  const o = await loadOrder(db, { tokenHash: sha256(token) });
  if (!o || o.orderStatus !== "delivered") return null;
  const done = (await db`select 1 from reviews where order_id = ${o.id}`).length > 0;
  return { orderId: o.id, number: o.number, firstName: (o.customer as { firstName?: string }).firstName ?? "", done };
}

export async function submitReview(i: ReviewInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await reviewContext(i.token);
  if (!ctx) return { ok: false, error: "Връзката е невалидна или поръчката още не е доставена." };
  if (ctx.done) return { ok: false, error: "За тази поръчка вече има подаден отзив. Благодарим ви!" };
  const rating = Math.round(Number(i.rating));
  const title = String(i.title ?? "").trim().slice(0, 120);
  const body = String(i.body ?? "").trim().slice(0, 2000);
  const author = String(i.author ?? "").trim().slice(0, 60);
  const city = String(i.city ?? "").trim().slice(0, 60) || null;
  if (!(rating >= 1 && rating <= 5)) return { ok: false, error: "Изберете оценка от 1 до 5." };
  if (!title || !body || !author) return { ok: false, error: "Попълнете име, заглавие и текст." };
  if (i.permission !== true) return { ok: false, error: "Без разрешение за публикуване не можем да запазим отзива." };
  try {
    await sql()`insert into reviews (author, city, rating, title, body, source, verified_purchase, order_id, permission, status)
      values (${author}, ${city}, ${rating}, ${title}, ${body}, 'site', true, ${ctx.orderId}, true, 'pending')`;
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { ok: false, error: "За тази поръчка вече има подаден отзив." };
    throw e;
  }
  return { ok: true };
}
