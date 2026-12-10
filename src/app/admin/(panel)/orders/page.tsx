import Link from "next/link";
import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUSES, PAYMENT_STATUSES, orderStatusLabel, paymentStatusLabel, type OrderStatus, type PaymentStatus } from "@/lib/orders/status";
import { normalizePhone, displayPhone } from "@/lib/validation/phone";
import { Badge, PageHead, Table, fmtDate, statusTone, td } from "@/components/admin/ui";

type SP = { q?: string; status?: string; pay?: string; carrier?: string; from?: string; to?: string; page?: string };
const PAGE = 30;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const u = await requireAdmin("orders.view");
  const sp = await searchParams;
  const db = sql();
  const page = Math.max(1, Number(sp.page) || 1);
  const conds = [db`true`];
  if (sp.q) {
    const q = sp.q.trim();
    const phone = normalizePhone(q);
    conds.push(db`(o.number ilike ${"%" + q + "%"} or (o.customer->>'lastName') ilike ${"%" + q + "%"} or (o.customer->>'firstName') ilike ${"%" + q + "%"}
      or (o.customer->>'email') ilike ${"%" + q + "%"} ${phone ? db`or o.customer->>'phone' = ${phone}` : db``})`);
  }
  if (sp.status && (ORDER_STATUSES as readonly string[]).includes(sp.status)) conds.push(db`o.order_status = ${sp.status}`);
  if (sp.pay && (PAYMENT_STATUSES as readonly string[]).includes(sp.pay)) conds.push(db`o.payment_status = ${sp.pay}`);
  if (sp.carrier === "econt" || sp.carrier === "speedy") conds.push(db`o.shipping->>'carrier' = ${sp.carrier}`);
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) conds.push(db`o.created_at >= ${sp.from}::date`);
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) conds.push(db`o.created_at < ${sp.to}::date + 1`);
  const where = conds.reduce((a, b) => db`${a} and ${b}`);
  const rows = await db`select o.id, o.number, o.created_at, o.order_status, o.payment_status, o.payment_method, o.total_minor,
      o.customer, o.shipping, (select waybill from shipments s where s.order_id = o.id order by created_at desc limit 1) as waybill,
      count(*) over()::int as total
    from orders o where ${where} order by o.created_at desc limit ${PAGE} offset ${(page - 1) * PAGE}`;
  const total = (rows[0]?.total as number) ?? 0;
  const qs = (p: Partial<SP>) => "?" + new URLSearchParams(Object.entries({ ...sp, ...p }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <>
      <PageHead title="Поръчки" sub={`${total} резултата`} actions={can(u.role, "orders.export") && <a href={`/api/admin/orders/export${qs({})}`} className="btn-ghost h-10 px-4 text-sm">Експорт CSV</a>} />
      <form className="mb-5 grid gap-2 rounded-soft border border-cream-line bg-cream-deep p-3 sm:grid-cols-3 lg:grid-cols-7">
        <input name="q" defaultValue={sp.q} placeholder="Номер, име, телефон, имейл" className="h-10 rounded-soft border border-cream-line px-3 text-sm lg:col-span-2" />
        <select name="status" defaultValue={sp.status} className="h-10 rounded-soft border border-cream-line px-2 text-sm">
          <option value="">Всички статуси</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{orderStatusLabel[s]}</option>)}
        </select>
        <select name="pay" defaultValue={sp.pay} className="h-10 rounded-soft border border-cream-line px-2 text-sm">
          <option value="">Всички плащания</option>
          {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{paymentStatusLabel[s]}</option>)}
        </select>
        <select name="carrier" defaultValue={sp.carrier} className="h-10 rounded-soft border border-cream-line px-2 text-sm">
          <option value="">Всички куриери</option><option value="econt">Еконт</option><option value="speedy">Спиди</option>
        </select>
        <input type="date" name="from" defaultValue={sp.from} aria-label="От дата" className="h-10 rounded-soft border border-cream-line px-2 text-sm" />
        <div className="flex gap-2">
          <input type="date" name="to" defaultValue={sp.to} aria-label="До дата" className="h-10 min-w-0 flex-1 rounded-soft border border-cream-line px-2 text-sm" />
          <button className="btn-primary h-10 px-3 text-sm">Търси</button>
        </div>
      </form>
      <Table head={["Номер", "Дата", "Клиент", "Доставка", "Статус", "Плащане", "Сума"]} empty={!rows.length}>
        {rows.map((o) => {
          const c = o.customer as { firstName: string; lastName: string; phone: string };
          const s = o.shipping as { carrier: string; deliveryType: string; city: string };
          return (
            <tr key={o.id as string} className="hover:bg-cream/60">
              <td className={td}><Link href={`/admin/orders/${o.id}`} className="font-medium text-wine underline-offset-4 hover:underline">{o.number as string}</Link></td>
              <td className={`${td} whitespace-nowrap text-ink-soft`}>{fmtDate(o.created_at as string)}</td>
              <td className={td}>{c.firstName} {c.lastName}<span className="block text-xs text-ink-mute">{displayPhone(c.phone)}</span></td>
              <td className={td}>{s.carrier === "econt" ? "Еконт" : "Спиди"} · {s.deliveryType === "office" ? "офис" : "адрес"}<span className="block text-xs text-ink-mute">{s.city}{o.waybill ? ` · ${o.waybill}` : ""}</span></td>
              <td className={td}><Badge tone={statusTone(o.order_status as string)}>{orderStatusLabel[o.order_status as OrderStatus]}</Badge></td>
              <td className={td}><Badge tone={statusTone(o.payment_status as string)}>{paymentStatusLabel[o.payment_status as PaymentStatus]}</Badge></td>
              <td className={`${td} text-right tabular-nums`}>{formatMoney(o.total_minor as number)}</td>
            </tr>
          );
        })}
      </Table>
      {total > PAGE && (
        <div className="mt-4 flex justify-between text-sm">
          {page > 1 ? <Link href={qs({ page: String(page - 1) })} className="underline">← По-нови</Link> : <span />}
          <span className="text-ink-mute">Страница {page} от {Math.ceil(total / PAGE)}</span>
          {page * PAGE < total ? <Link href={qs({ page: String(page + 1) })} className="underline">По-стари →</Link> : <span />}
        </div>
      )}
    </>
  );
}
