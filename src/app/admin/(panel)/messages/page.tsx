import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, str } from "@/lib/admin/flash";
import { Badge, Flash, PageHead, Table, fmtDate, td } from "@/components/admin/ui";

async function markHandled(f: FormData) {
  "use server";
  const u = await requireAdmin("messages.view");
  const id = Number(str(f, "id"));
  await sql()`update contact_messages set handled = true where id = ${id}`;
  await auditLog(u, "message.handled", "contact_message", String(id), null, { handled: true });
  revalidatePath("/admin/messages");
  back("/admin/messages", { ok: "Отбелязано като обработено" });
}

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireAdmin("messages.view");
  const sp = await searchParams;
  const rows = await sql()`select * from contact_messages order by handled, created_at desc limit 200`;
  return (
    <>
      <PageHead title="Съобщения" sub="Запитвания от „Контакти“ и заявки за връщане" />
      <Flash ok={sp.ok} />
      <Table head={["Дата", "Вид", "От", "Поръчка", "Съобщение", ""]} empty={!rows.length}>
        {rows.map((m) => (
          <tr key={m.id as number} className={m.handled ? "opacity-60" : ""}>
            <td className={`${td} whitespace-nowrap`}>{fmtDate(m.created_at as string)}</td>
            <td className={td}><Badge tone={m.type === "return" ? "wine" : "gray"}>{m.type === "return" ? "Връщане" : "Контакт"}</Badge>{m.reason ? <span className="block text-xs">{m.reason as string}</span> : null}</td>
            <td className={td}>{m.name as string}<a href={`mailto:${m.email}`} className="block text-xs underline">{m.email as string}</a>{m.phone ? <span className="block text-xs">{m.phone as string}</span> : null}</td>
            <td className={td}>{(m.order_number as string) ?? "—"}</td>
            <td className={`${td} max-w-md whitespace-pre-wrap text-ink-soft`}>{m.message as string}</td>
            <td className={td}>{!m.handled && <form action={markHandled}><input type="hidden" name="id" value={m.id as number} /><button className="text-xs underline">Обработено</button></form>}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
