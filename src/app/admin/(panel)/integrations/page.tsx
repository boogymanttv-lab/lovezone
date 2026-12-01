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
import { Badge, Btn, Card, Flash, PageHead, Table, fmtDate, td } from "@/components/admin/ui";
import { pollAction, resolveAction, retryAction, syncAction } from "./actions";

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("integrations.manage");
  const sp = await searchParams;
  const db = sql();
  const offices = await db`select carrier, count(*)::int as n, max(updated_at) as at from courier_offices group by carrier`;
  const errors = await db`select * from integration_errors where not resolved order by created_at desc limit 50`;
  const hooks = await db`select * from webhook_events order by received_at desc limit 25`;
  const emails = await db`select * from email_log order by created_at desc limit 25`;
  const off = (c: string) => offices.find((o) => o.carrier === c);
  const rows: [string, boolean, string][] = [
    ["База данни (DATABASE_URL)", true, "Supabase Postgres"],
    ["APP_SECRET", (process.env.APP_SECRET ?? "").length >= 32, "Подписване на токени за поръчки"],
    ["Плащане с карта", Boolean(cardProvider()), `PAYMENT_PROVIDER=${process.env.PAYMENT_PROVIDER || "stripe"}, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET`],
    ["Имейли (Resend)", emailConfigured(), "RESEND_API_KEY, EMAIL_FROM"],
    ["Известия към админ", Boolean(process.env.ADMIN_NOTIFICATION_EMAIL), "ADMIN_NOTIFICATION_EMAIL"],
    ["Еконт API", couriers.econt.configured(), "ECONT_USERNAME, ECONT_PASSWORD (ECONT_API_BASE_URL за demo)"],
    ["Спиди API", couriers.speedy.configured(), "SPEEDY_USERNAME, SPEEDY_PASSWORD, SPEEDY_SERVICE_ID"],
    ["Качване на медия", uploadsConfigured(), "NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY + bucket „media“"],
    ["Google Analytics 4 (директно, без GTM)", Boolean(GA4_ID), "NEXT_PUBLIC_GA4_ID (G-…)"],
    ["Google Ads — конверсия „Покупка“ + Enhanced Conversions", Boolean(ADS_ID && ADS_PURCHASE_LABEL), "NEXT_PUBLIC_GOOGLE_ADS_ID (AW-…), NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL"],
    ["GA4 резервен сървърен запис на покупки", ga4Configured() && Boolean(process.env.CRON_SECRET), "GA4_API_SECRET + CRON_SECRET (дневен cron)"],
    ["Потвърждение на сайта: Google Search Console", Boolean(process.env.GOOGLE_SITE_VERIFICATION), "GOOGLE_SITE_VERIFICATION"],
    ["Потвърждение на сайта: Bing Webmaster", Boolean(process.env.BING_SITE_VERIFICATION), "BING_SITE_VERIFICATION"],
    ["Потвърждение на домейна: Meta Business", Boolean(process.env.META_DOMAIN_VERIFICATION), "META_DOMAIN_VERIFICATION"],
    ["Meta Pixel + CAPI", capiConfigured(), "NEXT_PUBLIC_META_PIXEL_ID, META_CAPI_ACCESS_TOKEN"],
    ["Cron (статуси от куриери)", Boolean(process.env.CRON_SECRET), "CRON_SECRET (Vercel Cron)"],
  ];
  return (
    <>
      <PageHead title="Интеграции" sub="Ключовете се задават като променливи на средата (Vercel → Settings → Environment Variables), никога в кода." />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Състояние">
          <ul className="divide-y divide-cream-line text-sm">
            {rows.map(([k, ok, hint]) => (
              <li key={k} className="flex items-start justify-between gap-3 py-2">
                <span>{k}<span className="block text-xs text-ink-mute">{hint}</span></span>
                <Badge tone={ok ? "green" : "gray"}>{ok ? "Активно" : "Не е настроено"}</Badge>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Google Merchant Center (безплатни показвания в Google Покупки)">
          <p className="text-sm text-ink-soft">Адрес на продуктовия feed — поставете го в Merchant Center → Products → Feeds → Scheduled fetch:</p>
          <p className="mt-2 break-all rounded-soft bg-cream p-3 font-mono text-xs">{siteUrl()}/feeds/google-merchant.xml</p>
          <p className="mt-3 text-xs text-ink-mute">Feed-ът работи само в режим „На живо“ и при потвърдени текстове и съдържа основния (първия) пакет — цената му трябва да е същата като на главната страница. Продукти за лица над 18 г. са с ограничения в политиките на Google — възможно е да бъде отказан. Ако е така, сайтът продължава да работи нормално с реклами в Search.</p>
        </Card>
        <Card title="Куриери">
          {(["econt", "speedy"] as const).map((c) => (
            <form key={c} action={syncAction} className="mb-4 flex items-center justify-between gap-3 border-b border-cream-line pb-4 text-sm">
              <input type="hidden" name="carrier" value={c} />
              <span>
                <b>{couriers[c].name}</b>: {off(c) ? `${off(c)!.n} офиса/автомата, обновено ${fmtDate(off(c)!.at as string)}` : "няма синхронизирани офиси (клиентите въвеждат офиса ръчно)"}
              </span>
              <Btn variant="ghost" disabled={!couriers[c].configured()}>Синхронизирай</Btn>
            </form>
          ))}
          <form action={pollAction} className="flex items-center justify-between gap-3 text-sm">
            <span>Проверка за доставени пратки (автоматично веднъж дневно чрез Cron)</span>
            <Btn variant="ghost">Провери сега</Btn>
          </form>
          <p className="mt-4 text-xs text-ink-mute">Ръчна процедура при проблем с API: създайте товарителницата в системата на куриера и я въведете в поръчката („Ръчно въведен номер“).</p>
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
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-ink-soft">Webhook събития</h2>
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
