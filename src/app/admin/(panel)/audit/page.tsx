import { sql } from "@/lib/db/client";
import { requireAdmin, NO_IP_ACCOUNTS, withoutIp } from "@/lib/auth/session";
import { PageHead, Table, fmtDate, td } from "@/components/admin/ui";

export default async function AuditPage() {
  await requireAdmin("audit.view");
  const rows = await sql()`select * from audit_logs order by created_at desc limit 300`;
  const short = (v: unknown, email: unknown) => {
    const x = NO_IP_ACCOUNTS.includes(String(email).toLowerCase()) ? withoutIp(v) : v;
    return x ? JSON.stringify(x).slice(0, 220) : "—";
  };
  return (
    <>
      <PageHead title="История" sub="Последните 300 административни действия" />
      <Table head={["Кога", "Кой", "Действие", "Обект", "Преди", "След"]} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={r.id as number}>
            <td className={`${td} whitespace-nowrap`}>{fmtDate(r.created_at as string)}</td>
            <td className={td}>{r.actor_email as string}</td>
            <td className={`${td} font-mono text-xs`}>{r.action as string}</td>
            <td className={`${td} text-xs`}>{r.entity as string}{r.entity_id ? ` · ${String(r.entity_id).slice(0, 12)}` : ""}</td>
            <td className={`${td} max-w-xs break-all font-mono text-[11px] text-ink-mute`}>{short(r.before, r.actor_email)}</td>
            <td className={`${td} max-w-xs break-all font-mono text-[11px] text-ink-soft`}>{short(r.after, r.actor_email)}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
