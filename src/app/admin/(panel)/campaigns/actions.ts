"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, bool, int, str } from "@/lib/admin/flash";
import { loadSettings } from "@/lib/content/store";
import { ensureMarketingTables } from "@/lib/marketing/schema";
import { enqueueCampaign, sendTest, type CampaignContent } from "@/lib/marketing/campaigns";
import { emailConfigured } from "@/lib/email/send";

const P = "/admin/campaigns";
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

function read(f: FormData): CampaignContent & { name: string } {
  const c = {
    name: str(f, "name").slice(0, 120),
    subject: str(f, "subject").slice(0, 150),
    title: str(f, "title").slice(0, 150),
    body: String(f.get("body") ?? "").trim().slice(0, 6000),
    ctaLabel: str(f, "ctaLabel").slice(0, 60),
    ctaUrl: str(f, "ctaUrl").slice(0, 400),
  };
  if (c.ctaUrl && !/^(\/|https:\/\/)/.test(c.ctaUrl)) back(P, { err: "Адресът на бутона трябва да започва с / или https://" });
  if (!c.name || !c.subject || !c.title || !c.body) back(P, { err: "Попълнете име, тема, заглавие и текст" });
  return c;
}

export async function saveCampaign(f: FormData) {
  const u = await requireAdmin("marketing.manage");
  await ensureMarketingTables();
  const c = read(f);
  const mode = str(f, "mode"); // draft | now | schedule | test
  const db = sql();

  if (mode === "test") {
    if (!emailConfigured()) back(P, { err: "Имейлът още не е настроен (Resend). Тестът ще работи след настройката." });
    await sendTest(c, u.email);
    back(P, { ok: `Тестово писмо е изпратено до ${u.email}` });
  }

  let sendAt: Date | null = null;
  if (mode === "schedule") {
    // Полето е datetime-local в часа на София
    const raw = str(f, "sendAt");
    const d = raw ? new Date(new Date(raw + ":00Z").getTime() - sofiaOffsetMs(raw)) : null;
    if (!d || isNaN(d.getTime()) || d.getTime() < Date.now() - 60_000) back(P, { err: "Изберете дата и час в бъдещето" });
    sendAt = d;
  }
  const status = mode === "schedule" ? "scheduled" : "draft";
  const [r] = await db`insert into campaigns (name, subject, title, body, cta_label, cta_url, status, send_at)
    values (${c.name}, ${c.subject}, ${c.title}, ${c.body}, ${c.ctaLabel}, ${c.ctaUrl}, ${status}, ${sendAt}) returning id`;
  await auditLog(u, "campaign.create", "campaign", r.id as string, null, { name: c.name, mode });
  if (mode === "now") {
    const n = await enqueueCampaign(r.id as string);
    await auditLog(u, "campaign.send", "campaign", r.id as string, null, { recipients: n });
    revalidatePath(P);
    back(P, { ok: `Кампанията е в опашката за ${n} абоната. Писмата се изпращат при следващото пускане на задачата за имейли.` });
  }
  revalidatePath(P);
  back(P, { ok: mode === "schedule" ? "Кампанията е насрочена" : "Черновата е запазена" });
}

// Разликата София − UTC за дадена локална дата (лято +3, зима +2)
function sofiaOffsetMs(local: string) {
  const guess = new Date(local + ":00Z");
  const sofia = new Date(guess.toLocaleString("en-US", { timeZone: "Europe/Sofia" }));
  const utc = new Date(guess.toLocaleString("en-US", { timeZone: "UTC" }));
  return sofia.getTime() - utc.getTime();
}

export async function sendDraft(f: FormData) {
  const u = await requireAdmin("marketing.manage");
  const id = str(f, "id");
  const n = await enqueueCampaign(id);
  await auditLog(u, "campaign.send", "campaign", id, null, { recipients: n });
  revalidatePath(P);
  back(P, { ok: n ? `Кампанията е в опашката за ${n} абоната` : "Кампанията вече е изпратена или няма активни абонати" });
}

export async function cancelCampaign(f: FormData) {
  const u = await requireAdmin("marketing.manage");
  const id = str(f, "id");
  const db = sql();
  await db`update campaigns set status = 'cancelled' where id = ${id} and status in ('draft','scheduled','sending')`;
  await db`update email_queue set status = 'cancelled' where campaign_id = ${id} and status in ('pending','sending')`;
  await auditLog(u, "campaign.cancel", "campaign", id, null, null);
  revalidatePath(P);
  back(P, { ok: "Кампанията е отказана, чакащите писма са спрени" });
}

export async function saveWeekly(f: FormData) {
  const u = await requireAdmin("marketing.manage");
  const cur = (await loadSettings()).weekly;
  const value = {
    enabled: bool(f, "enabled"),
    weekday: clamp(int(f, "weekday") || cur.weekday, 1, 7),
    hour: clamp(Number.isFinite(Number(str(f, "hour"))) ? Math.round(Number(str(f, "hour"))) : cur.hour, 0, 23),
    subject: str(f, "subject").slice(0, 150),
    title: str(f, "title").slice(0, 150),
    body: String(f.get("body") ?? "").trim().slice(0, 6000),
    ctaLabel: str(f, "ctaLabel").slice(0, 60),
    ctaUrl: str(f, "ctaUrl").slice(0, 400),
  };
  if (value.ctaUrl && !/^(\/|https:\/\/)/.test(value.ctaUrl)) back(P, { err: "Адресът на бутона трябва да започва с / или https://" });
  if (value.enabled && (!value.subject || !value.body)) back(P, { err: "За да включите седмичния имейл, попълнете тема и текст" });
  const db = sql();
  await db`insert into site_settings (key, value, updated_by) values ('weekly', ${db.json(value as never)}, ${u.id})
    on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now()`;
  await auditLog(u, "settings.weekly", "site_settings", "weekly", cur, value);
  revalidatePath("/", "layout");
  back(P, { ok: value.enabled ? "Седмичният имейл е включен" : "Седмичният имейл е изключен" });
}
