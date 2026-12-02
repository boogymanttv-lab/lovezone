import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { loadSettings } from "@/lib/content/store";
import { ensureMarketingTables } from "@/lib/marketing/schema";
import { subscriberStats } from "@/lib/marketing/subscribers";
import { Badge, Btn, Card, Check, Flash, Input, PageHead, Select, Table, Textarea, fmtDate, td } from "@/components/admin/ui";
import { cancelCampaign, saveCampaign, saveWeekly, sendDraft } from "./actions";

export const dynamic = "force-dynamic";

const tone = { draft: "gray", scheduled: "gold", sending: "gold", sent: "green", cancelled: "gray" } as const;
const label = { draft: "Чернова", scheduled: "Насрочена", sending: "Изпраща се", sent: "Изпратена", cancelled: "Отказана" } as const;
const days = ["Понеделник", "Вторник", "Сряда", "Четвъртък", "Петък", "Събота", "Неделя"];

export default async function CampaignsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("marketing.manage");
  await ensureMarketingTables();
  const sp = await searchParams;
  const [w, stats, rows] = await Promise.all([
    loadSettings().then((s) => s.weekly),
    subscriberStats(),
    sql()`select c.*, 
        count(q.id) filter (where q.status = 'sent')::int sent, count(q.id) filter (where q.status in ('pending','sending'))::int waiting, count(q.id) filter (where q.status = 'failed')::int failed
      from campaigns c left join email_queue q on q.campaign_id = c.id group by c.id order by c.created_at desc limit 40`,
  ]);
  return (
    <>
      <PageHead title="Кампании" sub={`Писма към активните абонати (${stats.active}). На хора без активен абонамент не пишем — това изисква съгласие.`} />
      <Flash ok={sp.ok} err={sp.err} />

      <Card title="Седмичен имейл" className="mb-6">
        <form action={saveWeekly} className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-4"><Check label="Изпращай автоматично веднъж седмично" name="enabled" defaultChecked={w.enabled} /></div>
          <Select label="Ден" name="weekday" defaultValue={String(w.weekday)}>{days.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}</Select>
          <Input label="Не по-рано от час (София)" name="hour" type="number" min={0} max={23} defaultValue={w.hour} hint="Със задача веднъж дневно (около 08–09 ч.) ползвайте 8 или по-ранен час." />
          <div className="sm:col-span-2"><Input label="Тема" name="subject" defaultValue={w.subject} /></div>
          <div className="sm:col-span-4"><Input label="Заглавие в писмото" name="title" defaultValue={w.title} /></div>
          <div className="sm:col-span-4"><Textarea label="Текст (празен ред = нов абзац)" name="body" rows={4} defaultValue={w.body} /></div>
          <Input label="Текст на бутона" name="ctaLabel" defaultValue={w.ctaLabel} />
          <div className="sm:col-span-2"><Input label="Адрес на бутона (празно = началната страница)" name="ctaUrl" defaultValue={w.ctaUrl} /></div>
          <div className="flex items-end"><Btn>Запази</Btn></div>
        </form>
        <p className="mt-3 text-xs text-ink-mute">Идеята: сменяйте текста от време на време, за да не са все едни и същи писма. Всеки абонат получава най-много едно седмично писмо.</p>
      </Card>

      <Card title="Нова кампания" className="mb-6">
        <form action={saveCampaign} className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2"><Input label="Вътрешно име" name="name" required /></div>
          <div className="sm:col-span-2"><Input label="Тема на писмото" name="subject" required /></div>
          <div className="sm:col-span-4"><Input label="Заглавие в писмото" name="title" required /></div>
          <div className="sm:col-span-4"><Textarea label="Текст (празен ред = нов абзац; без HTML)" name="body" rows={5} required /></div>
          <Input label="Текст на бутона" name="ctaLabel" />
          <div className="sm:col-span-3"><Input label="Адрес на бутона (/… или https://…)" name="ctaUrl" /></div>
          <Input label="Насрочи за (час в София)" name="sendAt" type="datetime-local" />
          <div className="flex flex-wrap items-end gap-2 sm:col-span-3">
            <Btn name="mode" value="now" type="submit">Изпрати сега</Btn>
            <Btn name="mode" value="schedule" type="submit" variant="ghost">Насрочи</Btn>
            <Btn name="mode" value="draft" type="submit" variant="ghost">Запази чернова</Btn>
            <Btn name="mode" value="test" type="submit" variant="ghost">Тест до мен</Btn>
          </div>
        </form>
      </Card>

      <Table head={["Кампания", "Статус", "Кога", "Изпратени", "Чакат", "Грешки", ""]} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={r.id as string}>
            <td className={td}><div className="font-medium">{r.name as string}</div><div className="text-xs text-ink-mute">{r.subject as string}</div></td>
            <td className={td}><Badge tone={tone[r.status as keyof typeof tone]}>{label[r.status as keyof typeof label]}</Badge></td>
            <td className={td}>{fmtDate((r.send_at ?? r.queued_at ?? r.created_at) as Date)}</td>
            <td className={td}>{r.sent as number} / {r.queued_count as number}</td>
            <td className={td}>{r.waiting as number}</td>
            <td className={td}>{r.failed as number}</td>
            <td className={`${td} whitespace-nowrap`}>
              <div className="flex gap-2">
                {r.status === "draft" && <form action={sendDraft}><input type="hidden" name="id" value={r.id as string} /><Btn>Изпрати</Btn></form>}
                {["draft", "scheduled", "sending"].includes(r.status as string) && <form action={cancelCampaign}><input type="hidden" name="id" value={r.id as string} /><Btn variant="ghost">Откажи</Btn></form>}
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
