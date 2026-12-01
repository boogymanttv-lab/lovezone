import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { formatMoney } from "@/lib/money";
import { Badge, Btn, Card, Flash, Input, PageHead, Select, Table, fmtDate, td } from "@/components/admin/ui";
import { createCode, toggleCode } from "./actions";

export default async function PromotionsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; all?: string }> }) {
  await requireAdmin("promotions.manage");
  const sp = await searchParams;
  const db = sql();
  const codes = await db`select * from discount_codes ${sp.all ? db`` : db`where source_order_id is null`} order by created_at desc limit 200`;
  const offers = await db`select code, title from product_offers order by sort_order`;
  return (
    <>
      <PageHead title="Промо кодове" sub={sp.all ? "Всички кодове, вкл. автоматичните „за следваща поръчка“" : "Ръчно създадени кодове"} actions={<a href={sp.all ? "?" : "?all=1"} className="btn-ghost h-10 px-4 text-sm">{sp.all ? "Само ръчните" : "Покажи и автоматичните"}</a>} />
      <Flash ok={sp.ok} err={sp.err} />
      <Card title="Нов код" className="mb-6">
        <form action={createCode} className="grid gap-3 sm:grid-cols-4">
          <Input label="Код" name="code" required placeholder="LOVE10" />
          <Select label="Вид" name="kind"><option value="percent">Процент</option><option value="fixed">Фиксирана сума (€)</option></Select>
          <Input label="Стойност (% или €)" name="value" required inputMode="decimal" />
          <Input label="Мин. стойност на поръчката €" name="minOrder" inputMode="decimal" />
          <Input label="Валиден от" name="startsAt" type="datetime-local" />
          <Input label="Валиден до" name="endsAt" type="datetime-local" />
          <Input label="Общ лимит използвания" name="usageLimit" type="number" min={1} />
          <Input label="Лимит на клиент (телефон)" name="perCustomer" type="number" min={1} />
          <fieldset className="sm:col-span-2">
            <legend className="mb-1 text-xs font-medium text-ink-soft">Важи само за пакети (празно = всички)</legend>
            <div className="flex flex-wrap gap-3">
              {offers.map((o) => (
                <label key={o.code as string} className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="offers" value={o.code as string} className="accent-wine" />{o.title as string}</label>
              ))}
            </div>
          </fieldset>
          <Input label="Бележка (вътрешна)" name="note" />
          <div className="flex items-end"><Btn className="w-full">Създай</Btn></div>
        </form>
      </Card>
      <Table head={["Код", "Отстъпка", "Условия", "Използван", "Период", "Статус", ""]} empty={!codes.length}>
        {codes.map((c) => (
          <tr key={c.id as string}>
            <td className={`${td} font-mono`}>{c.code as string}{c.note ? <span className="block font-sans text-xs text-ink-mute">{c.note as string}</span> : null}</td>
            <td className={td}>{c.kind === "percent" ? `${c.value}%` : formatMoney(c.value as number)}</td>
            <td className={`${td} text-xs text-ink-soft`}>
              {(c.min_order_minor as number) > 0 && <>мин. {formatMoney(c.min_order_minor as number)}<br /></>}
              {c.allowed_offer_codes ? `пакети: ${(c.allowed_offer_codes as string[]).join(", ")}` : "всички пакети"}
              {c.per_customer_limit ? <><br />до {c.per_customer_limit as number} на клиент</> : null}
            </td>
            <td className={`${td} tabular-nums`}>{c.used_count as number}{c.usage_limit ? ` / ${c.usage_limit}` : ""}</td>
            <td className={`${td} text-xs text-ink-soft`}>{c.starts_at ? fmtDate(c.starts_at as string) : "—"}<br />{c.ends_at ? fmtDate(c.ends_at as string) : "без край"}</td>
            <td className={td}><Badge tone={c.active ? "green" : "gray"}>{c.active ? "Активен" : "Неактивен"}</Badge></td>
            <td className={td}>
              <form action={toggleCode}>
                <input type="hidden" name="id" value={c.id as string} />
                <input type="hidden" name="active" value={c.active ? "false" : "true"} />
                <button className="text-xs underline">{c.active ? "Деактивирай" : "Активирай"}</button>
              </form>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
