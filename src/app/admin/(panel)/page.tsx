import Link from "next/link";
import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { launchChecklist } from "@/lib/admin/checklist";
import { formatMoney } from "@/lib/money";
import { orderStatusLabel, type OrderStatus } from "@/lib/orders/status";
import { Badge, Card, Flash, PageHead } from "@/components/admin/ui";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ d?: string; forbidden?: string }> }) {
  const u = await requireAdmin("orders.view");
  const sp = await searchParams;
  const days = [7, 30, 90].includes(Number(sp.d)) ? Number(sp.d) : 30;
  const db = sql();
  const [totals] = await db`select count(*)::int as orders,
      coalesce(sum(total_minor) filter (where order_status not in ('cancelled')), 0)::int as revenue,
      count(*) filter (where order_status = 'new')::int as new_orders,
      count(*) filter (where order_status in ('confirmed','processing'))::int as processing,
      count(*) filter (where order_status = 'shipped')::int as shipped,
      count(*) filter (where order_status = 'delivered')::int as delivered,
      count(*) filter (where order_status in ('cancelled','returned','refunded'))::int as cancelled
    from orders where created_at > now() - make_interval(days => ${days})`;
  const perDay = await db`select to_char(d, 'DD.MM') as day, coalesce(count(o.id), 0)::int as n, coalesce(sum(o.total_minor), 0)::int as sum
    from generate_series((now() - make_interval(days => ${days - 1}))::date, now()::date, interval '1 day') d
    left join orders o on o.created_at::date = d::date and o.order_status <> 'cancelled' group by d order by d`;
  const [inv] = await db`select stock, low_stock_threshold, track_stock from inventory limit 1`;
  const [{ n: errors }] = await db`select count(*)::int as n from integration_errors where not resolved`;
  const [{ n: msgs }] = await db`select count(*)::int as n from contact_messages where not handled`;
  const latest = await db`select id, number, order_status, total_minor, created_at, customer->>'firstName' as fn from orders order by created_at desc limit 8`;
  const check = await launchChecklist();
  const max = Math.max(1, ...perDay.map((r) => r.n as number));
  const finance = can(u.role, "dashboard.finance");
  const aov = totals.orders ? Math.round((totals.revenue as number) / (totals.orders as number)) : 0;
  const blocking = check.filter((c) => c.blocking && !c.ok).length;

  return (
    <>
      <PageHead title="Табло" sub={`Последните ${days} дни`} actions={[7, 30, 90].map((d) => <Link key={d} href={`/admin?d=${d}`} className={`btn h-9 px-3 text-xs ${d === days ? "bg-ink text-cream" : "border border-cream-line bg-cream-deep"}`}>{d} дни</Link>)} />
      <Flash err={sp.forbidden ? "Нямате права за тази страница." : undefined} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Поръчки", String(totals.orders)],
          ...(finance ? [["Оборот", formatMoney(totals.revenue as number)], ["Средна поръчка", formatMoney(aov)]] : []),
          ["Нови (чакат)", String(totals.new_orders)],
          ["В обработка", String(totals.processing)],
          ["Изпратени", String(totals.shipped)],
          ["Доставени", String(totals.delivered)],
          ["Отказани/върнати", String(totals.cancelled)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-soft border border-cream-line bg-cream-deep p-4">
            <p className="text-[11px] uppercase tracking-[0.12em] text-ink-mute">{k}</p>
            <p className="mt-1 font-serif text-2xl font-bold tabular-nums md:text-3xl">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card title="Поръчки по дни">
          <div className="flex h-40 items-end gap-[2px]" role="img" aria-label="Графика на поръчките по дни">
            {perDay.map((r) => (
              <div key={r.day as string} className="group relative flex-1">
                <div className="w-full rounded-t-[2px] bg-wine/80 transition-colors group-hover:bg-wine" style={{ height: `${((r.n as number) / max) * 150 + 2}px` }} />
                <span className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-1 text-[11px] text-cream group-hover:block">
                  {r.day as string}: {r.n as number}{finance ? ` · ${formatMoney(r.sum as number)}` : ""}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-ink-mute"><span>{perDay[0]?.day as string}</span><span>{perDay.at(-1)?.day as string}</span></div>
        </Card>
        <Card title="Внимание">
          <ul className="space-y-2 text-sm">
            {inv?.track_stock && (inv.stock as number) <= (inv.low_stock_threshold as number) && <li><Link href="/admin/products" className="text-wine underline">Ниска наличност: {inv.stock as number} бр.</Link></li>}
            {!inv?.track_stock && <li className="text-ink-soft">Наличността не се следи (<Link href="/admin/products" className="underline">включи</Link>)</li>}
            {errors > 0 && <li><Link href="/admin/integrations" className="text-wine underline">{errors} грешки в интеграции</Link></li>}
            {msgs > 0 && <li><Link href="/admin/messages" className="underline">{msgs} необработени съобщения</Link></li>}
            {totals.new_orders > 0 && <li><Link href="/admin/orders?status=new" className="underline">{totals.new_orders} нови поръчки чакат обработка</Link></li>}
            {errors === 0 && msgs === 0 && totals.new_orders === 0 && <li className="text-ink-mute">Всичко е наред.</li>}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Последни поръчки" actions={<Link href="/admin/orders" className="text-xs underline">Всички</Link>}>
          <ul className="divide-y divide-cream-line text-sm">
            {latest.map((o) => (
              <li key={o.id as string} className="flex items-center justify-between gap-3 py-2.5">
                <Link href={`/admin/orders/${o.id}`} className="font-medium hover:text-wine">{o.number as string}</Link>
                <span className="flex-1 truncate text-ink-soft">{o.fn as string}</span>
                <Badge>{orderStatusLabel[o.order_status as OrderStatus]}</Badge>
                <span className="w-20 text-right tabular-nums">{formatMoney(o.total_minor as number)}</span>
              </li>
            ))}
            {!latest.length && <li className="py-6 text-center text-ink-mute">Още няма поръчки</li>}
          </ul>
        </Card>
        <Card title={`Готовност за пускане${blocking ? ` — ${blocking} блокиращи` : " — готово"}`}>
          <ul className="space-y-2 text-sm">
            {check.map((c) => (
              <li key={c.label} className="flex items-start gap-2">
                <span aria-hidden className={c.ok ? "text-[#2F5D34]" : c.blocking ? "text-wine" : "text-gold"}>{c.ok ? "✓" : c.blocking ? "✕" : "○"}</span>
                <span className="flex-1">
                  <Link href={c.href} className={c.ok ? "text-ink-soft" : "underline"}>{c.label}</Link>
                  {!c.ok && c.hint && <span className="block text-xs text-ink-mute">{c.hint}</span>}
                </span>
                {!c.ok && <span className="sr-only">{c.blocking ? "блокиращо" : "препоръчително"}</span>}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
