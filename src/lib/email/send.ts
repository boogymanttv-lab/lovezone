import { ensureKeys } from "@/lib/integrations/keys";
import "server-only";
import { Resend } from "resend";
import { hasDb, sql } from "@/lib/db/client";
import { maskEmail } from "@/lib/validation/phone";

let client: Resend | null = null;
export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

type Msg = { to: string; subject: string; html: string; replyTo?: string; template: string; orderId?: string | null; headers?: Record<string, string> };

// Изпраща имейл и записва резултата в email_log (без пълния адрес).
export async function sendEmail(m: Msg): Promise<boolean> {
  await ensureKeys();
  let logId: number | null = null;
  if (hasDb()) {
    const [r] = await sql()`insert into email_log (order_id, template, to_masked, status, attempts)
      values (${m.orderId ?? null}, ${m.template}, ${maskEmail(m.to)}, ${emailConfigured() ? "queued" : "skipped"}, 0) returning id`;
    logId = r.id as number;
  }
  if (!emailConfigured()) return false;
  client ??= new Resend(process.env.RESEND_API_KEY);
  let lastError = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const { data, error } = await client.emails.send({ from: process.env.EMAIL_FROM!, to: m.to, subject: m.subject, html: m.html, replyTo: m.replyTo, headers: m.headers });
      if (error) throw new Error(error.message);
      if (logId) await sql()`update email_log set status='sent', attempts=${attempt}, provider_id=${data?.id ?? null}, last_error=null where id=${logId}`;
      return true;
    } catch (e) {
      lastError = (e as Error).message.slice(0, 300);
      if (logId) await sql()`update email_log set status='failed', attempts=${attempt}, last_error=${lastError} where id=${logId}`;
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
  if (hasDb()) await sql()`insert into integration_errors (integration, operation, order_id, message) values ('resend', ${m.template}, ${m.orderId ?? null}, ${lastError})`;
  return false;
}
