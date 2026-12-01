import { sql } from "@/lib/db/client";
import { loadSettings } from "@/lib/content/store";
import { sendEmail } from "@/lib/email/send";
import { plainMessage } from "@/lib/email/templates";
import { guard, json, serverError } from "@/lib/security/api";
import { siteUrl } from "@/lib/seo/site-url";
import { contactSchema, fieldErrors } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const blocked = await guard(req, "contact", 4, 600);
  if (blocked) return blocked;
  const parsed = contactSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Моля, проверете полетата.", fieldErrors: fieldErrors(parsed.error) }, 400);
  const d = parsed.data;
  if (d.website) return json({ ok: true });
  try {
    await sql()`insert into contact_messages (type, name, email, phone, order_number, reason, message)
      values (${d.type}, ${d.name}, ${d.email}, ${d.phone || null}, ${d.order || null}, ${d.reason || null}, ${d.message})`;
    const to = process.env.ADMIN_NOTIFICATION_EMAIL;
    if (to) {
      const s = await loadSettings();
      const title = d.type === "return" ? `Заявка за връщане ${d.order}` : `Запитване от ${d.name}`;
      await sendEmail({
        to,
        replyTo: d.email,
        template: `contact_${d.type}`,
        subject: title,
        html: plainMessage({ siteUrl: siteUrl(), companyLine: s.company.legalName, contactLine: "" }, title, {
          Име: d.name, Имейл: d.email, Телефон: d.phone || "—", Поръчка: d.order || "—", Заявка: d.reason || "—", Съобщение: d.message,
        }),
      });
    }
    return json({ ok: true });
  } catch (e) {
    return serverError(e, "contact");
  }
}
