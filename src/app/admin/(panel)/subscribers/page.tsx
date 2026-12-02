import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, str } from "@/lib/admin/flash";
import { ensureMarketingTables } from "@/lib/marketing/schema";
import { subscriberStats } from "@/lib/marketing/subscribers";
import { Badge, Btn, Card, Flash, Input, LinkBtn, PageHead, Select, Table, fmtDate, td } from "@/components/admin/ui";

async function unsub(f: FormData) {
  "use server";
  const u = await requireAdmin("marketing.manage");
  const id = str(f, "id");
  const r = await sql()`update subscribers set status = 'unsubscribed', unsubscribed_at = coalesce(unsubscribed_at, now()) where id = ${id} returning id`;
  if (r.length) await sql()`update email_queue set status = 'cancelled' where subscriber_id = ${id} and status in ('pending','sending') and marketing`;
  await auditLog(u, "subscriber.unsubscribe", "subscriber", id, null, null);
  revalidatePath("/admin/subscribers");
  back("/admin/subscribers", { ok: "Абонатът е отписан" });
}

// Пълно изтриване (право „да бъдеш забравен“)
async function erase(f: FormData) {
  "use server";
  const u = await requireAdmin("marketing.manage");
  const id = str(f, "id");
  await sql()`delete from subscribers where id = ${id}`;
  await auditLog(u, "subscriber.delete", "subscriber", id, null, null);
  revalidatePath("/admin/subscribers");
  back("/admin/subscribers", { ok: "Данните на абоната са изтрити" });
}

const tone = { active: "green", pending: "gold", unsubscribed: "gray" } as const;
const label = { active: "Активен", pending: "Чака потвърждение", unsubscribed: "Отписан" } as const;

export default async function SubscribersPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; q?: string; s?: string }> }) {
  await requireAdmin("marketing.manage");
  await ensureMarketingTables();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase().slice(0, 80);
  const s = ["active", "pending", "unsubscribed"].includes(sp.s ?? "") ? sp.s! : "";
  const [stats, rows] = await Promise.all([
    subscriberStats(),
    sql()`select id, email, status, source, confirmed_at, created_at, discount_code from subscribers
      where (${s} = '' or status = ${s}) and (${q} = '' or email like ${"%" + q.replace(/[%_]/g, "") + "%"})
      order by created_at desc limit 500`,
  ]);
  const tiles: [string, number][] = [["Активни", stats.active], ["Чакат потвърждение", stats.pending], ["Отписани", stats.unsubscribed]];
  return (
    <>
      <PageHead title="Абонати" sub="Хората, които са се абонирали за имейли. Пишем само на активните (потвърдили)."
        actions={[<LinkBtn key="x" href={`/api/admin/subscribers?s=${s || "active"}`}>Свали CSV</LinkBtn>]} />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {tiles.map(([t, n]) => (
          <Card key={t}><p className="text-xs uppercase tracking-[0.12em] text-ink-mute">{t}</p><p className="mt-2 font-serif text-4xl">{n}</p></Card>
        ))}
      </div>
      <form className="mb-4 flex flex-wrap items-end gap-3" action="/admin/subscribers">
        <div className="w-64"><Input label="Търсене по имейл" name="q" defaultValue={q} /></div>
        <div className="w-52">
          <Select label="Статус" name="s" defaultValue={s}>
            <option value="">Всички</option><option value="active">Активни</option><option value="pending">Чакат потвърждение</option><option value="unsubscribed">Отписани</option>
          </Select>
        </div>
        <Btn variant="ghost">Филтрирай</Btn>
      </form>
      <Table head={["Записан", "Имейл", "Статус", "Източник", "Код", ""]} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={r.id as string}>
            <td className={`${td} whitespace-nowrap`}>{fmtDate(r.created_at as string)}</td>
            <td className={td}>{r.email as string}</td>
            <td className={td}><Badge tone={tone[r.status as keyof typeof tone]}>{label[r.status as keyof typeof label]}</Badge></td>
            <td className={td}>{r.source as string}</td>
            <td className={`${td} font-mono text-xs`}>{(r.discount_code as string) ?? "—"}</td>
            <td className={`${td} whitespace-nowrap`}>
              <div className="flex gap-3 text-xs">
                {r.status !== "unsubscribed" && <form action={unsub}><input type="hidden" name="id" value={r.id as string} /><button className="underline">Отпиши</button></form>}
                <form action={erase}><input type="hidden" name="id" value={r.id as string} /><button className="text-wine underline">Изтрий</button></form>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
