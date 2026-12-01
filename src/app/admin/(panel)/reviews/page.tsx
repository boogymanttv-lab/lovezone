import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { Badge, Btn, Card, Check, Flash, Input, PageHead, Select, Table, Textarea, td } from "@/components/admin/ui";
import { addReview, setReviewStatus } from "./actions";

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("reviews.manage");
  const sp = await searchParams;
  const rows = await sql()`select r.*, o.number from reviews r left join orders o on o.id = r.order_id order by r.created_at desc`;
  return (
    <>
      <PageHead title="Отзиви" sub="Само реални отзиви с разрешение за публикуване. Звездите в Google се генерират само от одобрените." />
      <Flash ok={sp.ok} err={sp.err} />
      <Card title="Добави реален отзив" className="mb-6">
        <form action={addReview} className="grid gap-3 sm:grid-cols-4">
          <Input label="Автор (както е разрешил)" name="author" required />
          <Input label="Град (по желание)" name="city" />
          <Select label="Оценка" name="rating">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}</Select>
          <Input label="Дата" name="date" type="date" />
          <Input label="Номер на поръчка (за „проверена покупка“)" name="order" />
          <Select label="Източник" name="source"><option value="email">Имейл</option><option value="site">Сайт</option><option value="instagram">Instagram</option><option value="facebook">Facebook</option><option value="other">Друго</option></Select>
          <div className="sm:col-span-2"><Input label="Заглавие" name="title" required /></div>
          <div className="sm:col-span-4"><Textarea label="Текст (без редакция на смисъла)" name="body" rows={3} required /></div>
          <div className="flex items-center justify-between gap-3 sm:col-span-4">
            <Check label="Клиентът е дал писмено разрешение за публикуване" name="permission" required />
            <Btn>Добави</Btn>
          </div>
        </form>
      </Card>
      <Table head={["Автор", "Оценка", "Отзив", "Поръчка", "Статус", ""]} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={r.id as string}>
            <td className={td}>{r.author as string}<span className="block text-xs text-ink-mute">{r.city as string} · {r.source as string}</span></td>
            <td className={td}>{"★".repeat(r.rating as number)}</td>
            <td className={`${td} max-w-md`}><b>{r.title as string}</b><span className="block text-xs text-ink-soft">{r.body as string}</span></td>
            <td className={td}>{(r.number as string) ?? "—"}{r.verified_purchase ? <Badge tone="green">проверена</Badge> : null}</td>
            <td className={td}><Badge tone={r.status === "approved" ? "green" : r.status === "hidden" ? "gray" : "gold"}>{r.status === "approved" ? "Публикуван" : r.status === "hidden" ? "Скрит" : "Чака"}</Badge></td>
            <td className={td}>
              <form action={setReviewStatus} className="flex gap-2">
                <input type="hidden" name="id" value={r.id as string} />
                {r.status !== "approved" && <button name="status" value="approved" className="text-xs underline">Одобри</button>}
                {r.status !== "hidden" && <button name="status" value="hidden" className="text-xs underline">Скрий</button>}
              </form>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
