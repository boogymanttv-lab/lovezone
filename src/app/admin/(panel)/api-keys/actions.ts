"use server";
import { revalidatePath } from "next/cache";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, str } from "@/lib/admin/flash";
import { KEY_GROUPS, deleteKey, saveKey } from "@/lib/integrations/keys";
import { emailConfigured, sendEmail } from "@/lib/email/send";

const P = "/admin/api-keys";

// Запазва въведените полета на една група. Празно поле = без промяна. Бутон „Изтрий“ премахва ключа от панела.
export async function saveGroup(f: FormData) {
  const u = await requireAdmin("integrations.manage");
  const group = KEY_GROUPS.find((g) => g.id === str(f, "group"));
  if (!group) back(P, { err: "Непозната група" });
  const del = str(f, "del");
  if (del) {
    if (!group!.keys.some((k) => k.name === del)) back(P, { err: "Непознат ключ" });
    await deleteKey(del);
    await auditLog(u, "apikey.delete", "integration_key", del, null, null);
    revalidatePath("/", "layout");
    back(P, { ok: "Ключът е изтрит от панела. Ако има стойност във Vercel, ще се ползва тя." });
  }
  const changed: string[] = [];
  for (const k of group!.keys) {
    const v = String(f.get(k.name) ?? "").trim();
    if (!v) continue;
    const r = await saveKey(k.name, v, u.id);
    if (!r.ok) back(P, { err: r.error });
    changed.push(k.name);
  }
  if (!changed.length) back(P, { err: "Не сте въвели нова стойност" });
  await auditLog(u, "apikey.save", "integration_key", group!.id, null, { keys: changed }); // само имената, никога стойностите
  revalidatePath("/", "layout");
  back(P, { ok: `Запазено: ${changed.length}. Промяната важи до минута на всички части на сайта.` });
}

export async function testEmail() {
  const u = await requireAdmin("integrations.manage");
  if (!emailConfigured()) back(P, { err: "Имейлът още не е настроен — въведете ключа на Resend и подателя." });
  const to = process.env.ADMIN_NOTIFICATION_EMAIL || u.email;
  const ok = await sendEmail({
    to,
    subject: "Тест от LoveZone",
    html: "<p style=\"font-family:Arial,sans-serif\">Имейлът работи. Това е тестово писмо от админ панела.</p>",
    template: "admin_test",
  });
  back(P, ok ? { ok: `Тестово писмо е изпратено до ${to}` } : { err: "Изпращането не успя. Проверете ключа и дали домейнът е потвърден в Resend." });
}
