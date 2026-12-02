import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { cardProvider } from "@/lib/payments";
import { couriers } from "@/lib/shipping";
import { emailConfigured } from "@/lib/email/send";
import { capiConfigured } from "@/lib/analytics/capi";
import { ADS_ID, ADS_PURCHASE_LABEL, GA4_ID } from "@/lib/analytics/config";
import { ga4Configured } from "@/lib/analytics/ga4";
import { uploadsConfigured } from "@/lib/admin/upload";
import { siteUrl } from "@/lib/seo/site-url";
import { Badge, Btn, StatusPill, Card, Flash, PageHead, Table, fmtDate, td } from "@/components/admin/ui";
import { pollAction, resolveAction, retryAction, syncAction } from "./actions";

export const maxDuration = 60;

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("integrations.manage");
  const sp = await searchParams;
  const db = sql();
  const offices = await db`select carrier, count(*)::int as n, max(updated_at) as at from courier_offices group by carrier`;
  const errors = await db`select * from integration_errors where not resolved order by created_at desc limit 50`;
  const hooks = await db`select * from webhook_events order by received_at desc limit 25`;
  const emails = await db`select * from email_log order by created_at desc limit 25`;
  const off = (c: string) => offices.find((o) => o.carrier === c);
  const groups: { title: string; items: [string, boolean][] }[] = [
    {
      title: "Основни",
      items: [
        ["База данни", true],
        ["Сигурност на поръчките", (process.env.APP_SECRET ?? "").length >= 32],
        ["Качване на снимки", uploadsConfigured()],
      ],
    },
    {
      title: "Плащане и доставка",
      items: [
        ["Плащане с карта", Boolean(cardProvider())],
        ["Еконт", couriers.econt.configured()],
        ["Спиди", couriers.speedy.configured()],
        ["Автоматични статуси на пратки", Boolean(process.env.CRON_SECRET)],
      ],
    },
    {
      title: "Имейли",
      items: [
        ["Изпращане на имейли", emailConfigured()],
        ["Известия към вас", Boolean(process.env.ADMIN_NOTIFICATION_EMAIL)],
      ],
    },
    {
      title: "Реклама и статистика",
      items: [
        ["Google Analytics", Boolean(GA4_ID)],
        ["Google Ads", Boolean(ADS_ID && ADS_PURCHASE_LABEL)],
        ["Резервно отчитане на покупки", ga4Configured() && Boolean(process.env.CRON_SECRET)],
        ["Meta (Facebook / Instagram)", capiConfigured()],
      ],
    },
    {
      title: "Потвърждение на сайта",
      items: [
        ["Google Search Console", Boolean(process.env.GOOGLE_SITE_VERIFICATION)],
        ["Bing", Boolean(process.env.BING_SITE_VERIFICATION)],
        ["Meta Business", Boolean(process.env.META_DOMAIN_VERIFICATION)],
      ],
    },
  ];
  const all = groups.flatMap((g) => g.items);
  const working = all.filter(([, ok]) => ok).length;
  return (
    <>
      <PageHead title="Интеграции" sub={`Работят ${working} от ${all.length}. Червените връзки се настройват от този, който поддържа сайта.`} />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((g) => (
          <section key={g.title} className="rounded-soft border border-cream-line bg-white p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink-mute">{g.title}</h2>
            <ul className="space-y-2">
              {g.items.map(([k, ok]) => (
                <li key={k} className="flex items-center justify-between gap-3 text-sm">
                  <span>{k}</span>
                  <StatusPill ok={ok} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Google Покупки (безплатни показвания)">
          <p className="text-sm text-ink-soft">Адрес на продуктовия feed — добавете го в Google Merchant Center като планирано изтегляне:</p>
          <p className="mt-2 break-all rounded-soft bg-cream p-3 font-mono text-xs">{siteUrl()}/feeds/google-merchant.xml</p>
          <p className="mt-3 text-xs text-ink-mute">Работи само когато сайтът е „На живо“ и текстовете са потвърдени. Продукти за лица над 18 г. имат ограничения в политиките на Google и е възможен отказ — сайтът продължава да работи нормално.</p>
        </Card>
        <Card title="Куриери">
          {(["econt", "speedy"] as const).map((c) => (
            <form key={c} action={syncAction} className="mb-4 flex items-center justify-between gap-3 border-b border-cream-line pb-4 text-sm">
              <input type="hidden" name="carrier" value={c} />
              <span>
                <b>{couriers[c].name}</b>: {off(c) ? `${off(c)!.n} офиса/автомата, обновено ${fmtDate(off(c)!.at as string)}` : "няма синхронизирани офиси (клиентите въвеждат офиса ръчно)"}
              </span>
              <Btn variant="ghost" disabled={!couriers[c].configured() && !couriers[c].officesPublic}>Синхронизирай</Btn>
            </form>
          ))}
          <form action={pollAction} className="flex items-center justify-between gap-3 text-sm">
            <span>Проверка за доставени пратки (автоматично веднъж дневно)</span>
            <Btn variant="ghost">Провери сега</Btn>
          </form>
          <p className="mt-4 text-xs text-ink-mute">При проблем създайте товарителницата в сайта на куриера и въведете номера ѝ в поръчката.</p>
        </Card>
      </div>

      <h2 className="mb-3 mt-10 text-sm font-semibold uppercase tracking-[0.12em] text-ink-soft">Неразрешени грешки</h2>
      <Table head={["Кога", "Интеграция", "Операция", "Съобщение", ""]} empty={!errors.length}>
        {errors.map((e) => (
          <tr key={e.id as number}>
            <td className={`${td} whitespace-nowrap`}>{fmtDate(e.created_at as string)}</td>
            <td className={td}>{e.integration as string}</td>
            <td className={td}>{e.operation as string}</td>
            <td className={`${td} max-w-md text-xs`}>{e.message as string}{e.order_id ? <a href={`/admin/orders/${e.order_id}`} className="block underline">към поръчката</a> : null}</td>
            <td className={td}>
              <div className="flex gap-3">
                <form action={retryAction}><input type="hidden" name="id" value={e.id as number} /><button className="text-xs underline">Повтори</button></form>
                <form action={resolveAction}><input type="hidden" name="id" value={e.id as number} /><button className="text-xs underline">Решено</button></form>
              </div>
            </td>
          </tr>
        ))}
      </Table>

      <div className="mt-10 grid gap-6 xl:grid-cols-2">
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-ink-soft">Известия от плащания и куриери</h2>
          <Table head={["Кога", "Тип", "Статус", "Опити"]} empty={!hooks.length}>
            {hooks.map((h) => (
              <tr key={h.id as number}>
                <td className={`${td} whitespace-nowrap text-xs`}>{fmtDate(h.received_at as string)}</td>
                <td className={`${td} text-xs`}>{h.provider as string} · {h.type as string}{h.error ? <span className="block text-wine">{h.error as string}</span> : null}</td>
                <td className={td}><Badge tone={h.status === "processed" ? "green" : h.status === "failed" ? "red" : "gray"}>{h.status as string}</Badge></td>
                <td className={td}>{h.attempts as number}</td>
              </tr>
            ))}
          </Table>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-ink-soft">Имейли</h2>
          <Table head={["Кога", "Шаблон", "До", "Статус"]} empty={!emails.length}>
            {emails.map((m) => (
              <tr key={m.id as number}>
                <td className={`${td} whitespace-nowrap text-xs`}>{fmtDate(m.created_at as string)}</td>
                <td className={`${td} text-xs`}>{m.template as string}</td>
                <td className={`${td} text-xs`}>{m.to_masked as string}</td>
                <td className={td}><Badge tone={m.status === "sent" ? "green" : m.status === "failed" ? "red" : "gray"}>{m.status as string}</Badge>{m.last_error ? <span className="block text-[11px] text-wine">{m.last_error as string}</span> : null}</td>
              </tr>
            ))}
          </Table>
        </div>
      </div>
    </>
  );
}
