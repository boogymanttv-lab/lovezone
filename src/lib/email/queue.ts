import { ensureKeys } from "@/lib/integrations/keys";
import "server-only";
import { sql } from "@/lib/db/client";
import { ensureMarketingTables } from "@/lib/marketing/schema";
import { listUnsubHeaders } from "@/lib/marketing/subscribers";
import { isOptedOut, optoutHeaders } from "@/lib/marketing/automation";
import { emailConfigured, sendEmail } from "./send";

type Queued = { to: string; subject: string; html: string; template: string; subscriberId?: string | null; marketing?: boolean; sendAfter?: Date };

export async function enqueueEmail(m: Queued) {
  await ensureMarketingTables();
  await sql()`insert into email_queue (to_email, subscriber_id, template, subject, html, marketing, send_after)
    values (${m.to}, ${m.subscriberId ?? null}, ${m.template}, ${m.subject}, ${m.html}, ${m.marketing ?? true}, ${m.sendAfter ?? new Date()})`;
}

// Изпраща порция от опашката. Маркетинговите писма се пращат само на АКТИВНИ абонати в момента на изпращане.
// Безплатният план на Resend позволява ~100 имейла на ден, затова порцията е ограничена.
export async function processQueue(limit = 80): Promise<{ sent: number; failed: number; cancelled: number; skipped?: boolean }> {
  await ensureKeys();
  if (!emailConfigured()) return { sent: 0, failed: 0, cancelled: 0, skipped: true };
  await ensureMarketingTables();
  const db = sql();
  await db`update email_queue set status = 'pending' where status = 'sending' and created_at < now() - interval '30 minutes'`;
  const rows = await db`update email_queue set status = 'sending', attempts = attempts + 1
    where id in (select id from email_queue where status = 'pending' and send_after <= now() order by send_after, id limit ${limit} for update skip locked)
    returning id, to_email, subscriber_id, cart_id, order_id, template, subject, html, marketing, attempts`;
  let sent = 0, failed = 0, cancelled = 0;
  for (const r of rows) {
    let headers: Record<string, string> | undefined;
    const auto = r.cart_id || r.order_id;
    if (auto) {
      // Напомняне/покана: пращаме само ако количката е още отворена (или няма отзив) и адресът не се е отказал
      let skip = await isOptedOut(r.to_email as string);
      if (!skip && r.cart_id) skip = !(await db`select 1 from abandoned_carts where id = ${r.cart_id as string} and status = 'open'`).length;
      if (!skip && r.order_id) skip = (await db`select 1 from reviews where order_id = ${r.order_id as string}`).length > 0;
      if (skip) {
        await db`update email_queue set status = 'cancelled' where id = ${r.id as number}`;
        cancelled++;
        continue;
      }
      headers = optoutHeaders(r.to_email as string);
    } else if (r.marketing) {
      const [s] = r.subscriber_id ? await db`select status, unsub_token from subscribers where id = ${r.subscriber_id as string}` : [];
      if (!s || s.status !== "active") {
        await db`update email_queue set status = 'cancelled' where id = ${r.id as number}`;
        cancelled++;
        continue;
      }
      headers = listUnsubHeaders(s.unsub_token as string);
    }
    const ok = await sendEmail({ to: r.to_email as string, subject: r.subject as string, html: r.html as string, template: r.template as string, headers, orderId: (r.order_id as string | null) ?? null });
    if (ok) {
      await db`update email_queue set status = 'sent', sent_at = now(), last_error = null where id = ${r.id as number}`;
      sent++;
    } else if ((r.attempts as number) >= 3) {
      await db`update email_queue set status = 'failed', last_error = 'Неуспешно изпращане' where id = ${r.id as number}`;
      failed++;
    } else {
      await db`update email_queue set status = 'pending', send_after = now() + interval '15 minutes', last_error = 'Ще опита отново' where id = ${r.id as number}`;
      failed++;
    }
  }
  return { sent, failed, cancelled };
}
