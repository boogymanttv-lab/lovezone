import "server-only";
import { sql } from "@/lib/db/client";
import { loadSettings } from "@/lib/content/store";
import { marketingEmail, unsubscribeUrl } from "@/lib/email/marketing";
import { listUnsubHeaders } from "./subscribers";
import { siteUrl } from "@/lib/seo/site-url";
import { emailCtx } from "./ctx";
import { ensureMarketingTables } from "./schema";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Обикновен текст → безопасен HTML (абзаци, нови редове). Без суров HTML от админа.
export function bodyToHtml(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p style="font-size:15px;line-height:1.7;color:#4A4542">${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

// Само https:// или път от сайта
export function safeCtaUrl(u: string): string {
  const v = u.trim();
  if (!v) return siteUrl();
  if (v.startsWith("/")) return siteUrl() + v;
  return /^https:\/\//.test(v) ? v : siteUrl();
}

export type CampaignContent = { subject: string; title: string; body: string; ctaLabel: string; ctaUrl: string };

export async function renderCampaign(c: CampaignContent, unsub: string) {
  return marketingEmail(await emailCtx(), {
    subject: c.subject,
    title: c.title,
    bodyHtml: bodyToHtml(c.body),
    cta: c.ctaLabel.trim() ? { href: safeCtaUrl(c.ctaUrl), label: c.ctaLabel.trim() } : undefined,
    unsubscribeUrl: unsub,
  });
}

// Слага кампанията в опашката за всички АКТИВНИ абонати. Атомарно: втори опит за същата кампания не прави нищо.
export async function enqueueCampaign(id: string): Promise<number> {
  await ensureMarketingTables();
  const db = sql();
  const [c] = await db`update campaigns set status = 'sending', queued_at = now() where id = ${id} and status in ('draft','scheduled') returning *`;
  if (!c) return 0;
  const content: CampaignContent = { subject: c.subject, title: c.title, body: c.body, ctaLabel: c.cta_label, ctaUrl: c.cta_url };
  const subs = await db`select id, email, unsub_token from subscribers where status = 'active' order by created_at`;
  let n = 0;
  for (let i = 0; i < subs.length; i += 200) {
    const rows = [];
    for (const s of subs.slice(i, i + 200)) {
      const m = await renderCampaign(content, unsubscribeUrl(s.unsub_token as string));
      rows.push({ to_email: s.email, subscriber_id: s.id, template: "campaign", subject: m.subject, html: m.html, marketing: true, campaign_id: id });
    }
    if (rows.length) await db`insert into email_queue ${db(rows as never)}`;
    n += rows.length;
  }
  await db`update campaigns set status = 'sent', queued_count = ${n} where id = ${id}`;
  return n;
}

export async function sendTest(content: CampaignContent, to: string) {
  const { sendEmail } = await import("@/lib/email/send");
  const m = await renderCampaign(content, `${siteUrl()}/otpisvane`);
  return sendEmail({ to, subject: `[ТЕСТ] ${m.subject}`, html: m.html, template: "campaign_test" });
}

// Седмица по ISO в часова зона София: { key: "2026-W49", weekday: 1–7, hour }
export function sofiaWeek(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  const d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
  const weekday = d.getUTCDay() || 7;
  const th = new Date(d);
  th.setUTCDate(d.getUTCDate() + 4 - weekday);
  const y = th.getUTCFullYear();
  const week = Math.ceil(((th.getTime() - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return { key: `${y}-W${String(week).padStart(2, "0")}`, weekday, hour: +p.hour };
}

// Извиква се от задачата за имейли: насрочените кампании и седмичният бюлетин
export async function runScheduledCampaigns(now = new Date()) {
  await ensureMarketingTables();
  const db = sql();
  const out = { scheduled: 0, weekly: 0 };
  const due = await db`select id from campaigns where status = 'scheduled' and send_at <= ${now}`;
  for (const c of due) if ((await enqueueCampaign(c.id as string)) >= 0) out.scheduled++;

  const w = (await loadSettings()).weekly;
  if (w.enabled && w.subject.trim() && w.body.trim()) {
    const t = sofiaWeek(now);
    if (t.weekday === w.weekday && t.hour >= w.hour) {
      // week_key е уникален → само една кампания на седмица, дори при паралелни извиквания
      const [c] = await db`insert into campaigns (kind, week_key, name, subject, title, body, cta_label, cta_url, status, send_at)
        values ('weekly', ${t.key}, ${"Седмичен бюлетин " + t.key}, ${w.subject}, ${w.title}, ${w.body}, ${w.ctaLabel}, ${w.ctaUrl}, 'scheduled', ${now})
        on conflict (week_key) do nothing returning id`;
      if (c) {
        await enqueueCampaign(c.id as string);
        out.weekly++;
      }
    }
  }
  return out;
}
