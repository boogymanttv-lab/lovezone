import { requireAdmin } from "@/lib/auth/session";
import { KEY_GROUPS, VERCEL_ONLY, keyStatuses } from "@/lib/integrations/keys";
import { Badge, Btn, Card, Flash, PageHead, StatusPill } from "@/components/admin/ui";
import { saveGroup, testEmail } from "./actions";

export const dynamic = "force-dynamic";

const src = { panel: ["green", "Въведен тук"], vercel: ["gold", "От Vercel"], none: ["gray", "Не е зададен"] } as const;

export default async function ApiKeysPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("integrations.manage");
  const sp = await searchParams;
  const st = await keyStatuses();
  const vercel = VERCEL_ONLY.map((v) => ({ ...v, ok: Boolean(process.env[v.name]) }));
  return (
    <>
      <PageHead title="API" sub="Ключовете и данните за връзка с външни услуги. Празно поле = без промяна; сегашните стойности не се показват." />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-6 xl:grid-cols-2">
        {KEY_GROUPS.map((g) => (
          <Card key={g.id} title={g.title}>
            <p className="mb-4 text-sm text-ink-soft">{g.help}</p>
            <form action={saveGroup} autoComplete="off" className="space-y-4">
              <input type="hidden" name="group" value={g.id} />
              {g.keys.map((k) => {
                const s = st[k.name];
                const [tone, text] = src[s.source];
                return (
                  <div key={k.name}>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label htmlFor={k.name} className="text-sm font-medium">{k.label}</label>
                      <Badge tone={tone}>{text}</Badge>
                    </div>
                    <div className="flex gap-2">
                      <input
                        id={k.name}
                        name={k.name}
                        type={k.secret ? "password" : "text"}
                        autoComplete="new-password"
                        spellCheck={false}
                        placeholder={s.set ? s.preview : k.placeholder ?? "Поставете стойността тук"}
                        className="w-full rounded-soft border border-cream-line bg-white px-3 py-2 text-sm"
                      />
                      {s.source === "panel" && <Btn name="del" value={k.name} variant="ghost" formNoValidate>Изтрий</Btn>}
                    </div>
                    {k.hint && <p className="mt-1 text-xs text-ink-mute">{k.hint}</p>}
                    <p className="mt-1 font-mono text-[11px] text-ink-mute">{k.name}</p>
                  </div>
                );
              })}
              <Btn>Запази</Btn>
            </form>
            {g.id === "email" && (
              <form action={testEmail} className="mt-4 border-t border-cream-line pt-4">
                <Btn variant="ghost">Изпрати тестово писмо</Btn>
              </form>
            )}
          </Card>
        ))}
        <Card title="Само във Vercel (по-чувствителни)">
          <p className="mb-4 text-sm text-ink-soft">Тези ключове се слагат само във Vercel → Settings → Environment Variables. Тук се вижда само дали са зададени.</p>
          <ul className="space-y-3">
            {vercel.map((v) => (
              <li key={v.name} className="flex items-center justify-between gap-3 text-sm">
                <span>{v.label}<span className="block font-mono text-[11px] text-ink-mute">{v.name}</span></span>
                <StatusPill ok={v.ok} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <p className="mt-6 text-xs text-ink-mute">Въведените тук стойности са криптирани в базата. Ако в Vercel има същия ключ, ползва се въведеният тук. При смяна на APP_SECRET въведените тук ключове трябва да се въведат наново.</p>
    </>
  );
}
