import { sql } from "@/lib/db/client";
import { ImageField } from "@/components/admin/ImageField";
import { requireAdmin } from "@/lib/auth/session";
import { Btn, Card, Check, Flash, Input, PageHead } from "@/components/admin/ui";
import { saveSeo } from "./actions";
import { SEO_PATHS } from "./paths";

export default async function SeoPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("seo.manage");
  const sp = await searchParams;
  const rows = new Map((await sql()`select * from page_seo`).map((r) => [r.path as string, r]));
  return (
    <>
      <PageHead title="SEO" sub="Празно поле = текстът по подразбиране. Canonical адресите се генерират автоматично. В режим „Предварителен преглед“ целият сайт е noindex." />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-4 xl:grid-cols-2">
        {SEO_PATHS.map((p) => {
          const r = rows.get(p.path);
          return (
            <Card key={p.path} title={`${p.label} — ${p.path}`}>
              <form action={saveSeo} className="space-y-3">
                <input type="hidden" name="path" value={p.path} />
                <Input label="Title (≤ 60 символа)" name="title" maxLength={70} defaultValue={(r?.title as string) ?? ""} />
                <Input label="Meta description (≤ 155 символа)" name="description" maxLength={170} defaultValue={(r?.description as string) ?? ""} />
                <ImageField label="Снимка за споделяне (1200×630)" name="ogImage" defaultValue={(r?.og_image as string) ?? ""} />
                <div className="flex items-center justify-between"><Check label="noindex" name="noindex" defaultChecked={Boolean(r?.noindex)} /><Btn variant="ghost">Запази</Btn></div>
              </form>
            </Card>
          );
        })}
      </div>
    </>
  );
}
