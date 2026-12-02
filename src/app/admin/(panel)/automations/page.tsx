import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { loadSettings } from "@/lib/content/store";
import { ensureMarketingTables } from "@/lib/marketing/schema";
import { formatMoney } from "@/lib/money";
import { Badge, Btn, Card, Check, Flash, Input, PageHead, Table, fmtDate, td } from "@/components/admin/ui";
import { saveAutomation, stopCart } from "./actions";

export const dynamic = "force-dynamic";

const tone = { open: "gold", recovered: "green", stopped: "gray" } as const;
const label = { open: "Чака", recovered: "Завършена", stopped: "Спряна" } as const;

export default async function AutomationsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("marketing.manage");
  await ensureMarketingTables();
  const sp = await searchParams;
  const a = (await loadSettings()).automation;
  const db = sql();
  const [[c], [q], [rv], carts] = await Promise.all([
    db`select count(*) filter (where status = 'open')::int open, count(*) filter (where status = 'recovered')::int recovered, count(*)::int total from abandoned_carts`,
    db`select count(*) filter (where status = 'pending' and (cart_id is not null or order_id is not null))::int pending from email_queue`,
    db`select count(*) filter (where status = 'pending')::int pending, count(*) filter (where source = 'site')::int received from reviews`,
    db`select id, email, status, total_minor, created_at from abandoned_carts order by created_at desc limit 50`,
  ]);
  const tiles: [string, number][] = [
    ["Колички на изчакване", c.open], ["Довършени след напомняне", c.recovered],
    ["Писма в опашката", q.pending], ["Отзиви за одобрение", rv.pending],
  ];
  return (
    <>
      <PageHead title="Автоматизации" sub="Напомняния за количка и покани за отзив. Пращат се само на хора, които са дали съгласие." />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map(([t, n]) => (
          <Card key={t}><p className="text-xs text-ink-mute">{t}</p><p className="mt-1 text-2xl font-semibold">{n}</p></Card>
        ))}
      </div>
      <Card title="Настройки" className="mb-6">
        <form action={saveAutomation} className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-3 sm:col-span-3"><Check label="Напомняния за изоставена количка (само при отметка в поръчката)" name="cartEnabled" defaultChecked={a.cartEnabled} /></div>
          <Input label="1-во писмо след (часове)" name="d1" type="number" min={1} max={24} defaultValue={a.cartDelaysHours[0]} />
          <Input label="2-ро писмо след (часове)" name="d2" type="number" min={2} max={96} defaultValue={a.cartDelaysHours[1]} />
          <Input label="3-то писмо след (часове)" name="d3" type="number" min={3} max={240} defaultValue={a.cartDelaysHours[2]} />
          <Input label="Отстъпка в 3-то писмо (%, 0 = без)" name="cartDiscountPercent" type="number" min={0} max={30} defaultValue={a.cartDiscountPercent} hint="Личен еднократен код, важи 7 дни." />
          <div className="space-y-3 sm:col-span-3"><Check label="Покана за отзив след доставка" name="reviewEnabled" defaultChecked={a.reviewEnabled} /></div>
          <Input label="Покана за отзив след (дни от доставката)" name="reviewDelayDays" type="number" min={1} max={60} defaultValue={a.reviewDelayDays} />
          <div className="flex items-end sm:col-span-3"><Btn>Запази</Btn></div>
        </form>
        <p className="mt-4 text-xs text-ink-mute">Писмата се изпращат от опашката при всяко извикане на /api/cron/emails (виж инструкциите за външен таймер на всеки час). Получените отзиви се одобряват в „Отзиви“.</p>
      </Card>
      <Table head={["Имейл", "Количка", "Статус", "Дата", ""]} empty={!carts.length}>
        {carts.map((r) => (
          <tr key={r.id as string}>
            <td className={td}>{r.email as string}</td>
            <td className={td}>{formatMoney(r.total_minor as number)}</td>
            <td className={td}><Badge tone={tone[r.status as keyof typeof tone]}>{label[r.status as keyof typeof label]}</Badge></td>
            <td className={td}>{fmtDate(r.created_at as Date)}</td>
            <td className={td}>
              {r.status === "open" && (
                <form action={stopCart}><input type="hidden" name="id" value={r.id as string} /><Btn variant="ghost">Спри</Btn></form>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
