import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { mapOffer, mapProduct } from "@/lib/content/store";
import { formatMoney } from "@/lib/money";
import { uploadsConfigured } from "@/lib/admin/upload";
import { Btn, Card, Check, Flash, Input, PageHead, Textarea, fmtDate } from "@/components/admin/ui";
import { adjustStock, inventorySettings, saveOffer, saveProduct, uploadAction } from "./actions";

const eur = (m: number | null) => (m === null ? "" : (m / 100).toFixed(2).replace(".", ","));

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const u = await requireAdmin("inventory.manage");
  const sp = await searchParams;
  const db = sql();
  const [pr] = await db`select * from products order by created_at limit 1`;
  if (!pr) return <p>Няма продукт. Пуснете npm run db:seed.</p>;
  const p = mapProduct(pr);
  const offers = (await db`select * from product_offers where product_id = ${p.id} order by sort_order`).map(mapOffer);
  const [inv] = await db`select * from inventory where product_id = ${p.id}`;
  const moves = await db`select m.*, a.email from stock_movements m left join admin_users a on a.id = m.actor_id order by m.created_at desc limit 15`;
  const catalog = can(u.role, "catalog.manage");

  return (
    <>
      <PageHead title="Продукт и пакети" />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          {catalog && (
            <Card title="Продукт">
              <form action={saveProduct} className="space-y-4">
                <input type="hidden" name="id" value={p.id} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Кратко име" name="name" defaultValue={p.name} required />
                  <Input label="Пълно име (за SEO и Schema)" name="fullName" defaultValue={p.fullName} required />
                </div>
                <Textarea label="Кратко описание (под заглавието)" name="subhead" defaultValue={p.subhead} rows={3} />
                <Textarea label="Подробно описание (по желание)" name="description" defaultValue={p.description} rows={4} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Минимална възраст" name="minAge" type="number" defaultValue={p.minAge ?? ""} />
                  <Input label="GTIN / баркод (само ако е реален)" name="gtin" defaultValue={p.gtin ?? ""} />
                </div>
                <Textarea label="Снимки — по една на ред: адрес | описание (alt)" name="images" rows={6} defaultValue={p.images.map((i) => `${i.src} | ${i.alt}`).join("\n")} hint="Първата снимка е основната (LCP). Препоръчително 1600×2000 px (4:5)." />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Видео (MP4/WebM адрес, по желание)" name="videoSrc" defaultValue={p.video?.src ?? ""} />
                  <Input label="Постер на видеото" name="videoPoster" defaultValue={p.video?.poster ?? ""} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="SEO заглавие (≤ 60 символа)" name="seoTitle" maxLength={70} defaultValue={p.seoTitle ?? ""} />
                  <Input label="SEO описание (≤ 155 символа)" name="seoDescription" maxLength={170} defaultValue={p.seoDescription ?? ""} />
                </div>
                <Check label="Потвърждавам, че текстовете и характеристиките отговарят на реалния продукт" name="contentConfirmed" defaultChecked={p.contentConfirmed} />
                <Btn>Запази продукта</Btn>
              </form>
            </Card>
          )}

          {catalog && (
            <Card title="Пакети и цени">
              <p className="mb-4 text-xs text-ink-mute">„Стара цена“ попълвайте само ако е реална предишна цена (най-ниската за последните 30 дни преди намалението).</p>
              <div className="space-y-5">
                {[...offers, null].map((o) => (
                  <form key={o?.id ?? "new"} action={saveOffer} className="grid gap-3 rounded-soft border border-cream-line p-4 sm:grid-cols-6">
                    <input type="hidden" name="id" value={o?.id ?? ""} />
                    {!o && <div className="sm:col-span-6"><p className="text-sm font-medium">Нов пакет</p></div>}
                    {!o && <div className="sm:col-span-2"><Input label="Код (латиница)" name="code" required /></div>}
                    <div className="sm:col-span-2"><Input label="Име" name="title" defaultValue={o?.title} required /></div>
                    <div className="sm:col-span-2"><Input label="Кратко (напр. „2 игри“)" name="short" defaultValue={o?.short} /></div>
                    <div className={o ? "sm:col-span-2" : "sm:col-span-6"}><Input label="SKU" name="sku" defaultValue={o?.sku} required /></div>
                    <div className="sm:col-span-6"><Input label="Описание" name="description" defaultValue={o?.description} /></div>
                    <div className="sm:col-span-1"><Input label="Цена €" name="price" defaultValue={eur(o?.priceMinor ?? null)} required inputMode="decimal" /></div>
                    <div className="sm:col-span-1"><Input label="Стара цена €" name="compareAt" defaultValue={eur(o?.compareAtMinor ?? null)} inputMode="decimal" /></div>
                    <div className="sm:col-span-1"><Input label="Игри в пакета" name="units" type="number" min={1} defaultValue={o?.units ?? 1} /></div>
                    <div className="sm:col-span-1"><Input label="Ред" name="sortOrder" type="number" defaultValue={o?.sortOrder ?? offers.length + 1} /></div>
                    <div className="sm:col-span-2"><Input label="Етикет (по желание)" name="badge" defaultValue={o?.badge ?? ""} /></div>
                    <div className="flex items-center justify-between gap-3 sm:col-span-6">
                      <Check label="Активен" name="active" defaultChecked={o?.active ?? true} />
                      <Btn variant={o ? "ghost" : "primary"}>{o ? "Запази" : "Добави пакет"}</Btn>
                    </div>
                  </form>
                ))}
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card title="Наличност">
            <p className="font-serif text-4xl tabular-nums">{inv?.stock ?? 0} <span className="text-base text-ink-mute">игри</span></p>
            <p className="mt-1 text-xs text-ink-mute">Пакетите консумират броя игри в тях. {inv?.track_stock ? "Следи се." : "НЕ се следи — продажбите не се ограничават."}</p>
            <form action={inventorySettings} className="mt-4 flex flex-wrap items-end gap-3">
              <Check label="Следи наличността" name="trackStock" defaultChecked={Boolean(inv?.track_stock)} />
              <div className="w-28"><Input label="Ниска при ≤" name="low" type="number" defaultValue={inv?.low_stock_threshold ?? 10} /></div>
              <Btn variant="ghost">Запази</Btn>
            </form>
            <form action={adjustStock} className="mt-4 grid grid-cols-[100px_1fr_auto] items-end gap-2 border-t border-cream-line pt-4">
              <Input label="+/− бр." name="delta" type="number" required />
              <Input label="Причина" name="reason" placeholder="Нова доставка от печатницата" required />
              <Btn>OK</Btn>
            </form>
            <ul className="mt-4 space-y-1 text-xs text-ink-soft">
              {moves.map((m) => (
                <li key={m.id as number}>{fmtDate(m.created_at as string)} · <b className={(m.delta as number) > 0 ? "text-[#2F5D34]" : "text-wine"}>{(m.delta as number) > 0 ? "+" : ""}{m.delta as number}</b> → {m.stock_after as number} · {(m.note as string) ?? m.reason as string}{m.email ? ` (${m.email})` : ""}</li>
              ))}
            </ul>
          </Card>

          {catalog && (
            <Card title="Качване на медия">
              {uploadsConfigured() ? (
                <form action={uploadAction} className="space-y-3">
                  <input type="file" name="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" className="block w-full text-sm" required />
                  <Btn variant="ghost">Качи</Btn>
                  <p className="text-xs text-ink-mute">JPG/PNG/WebP/AVIF до 6 MB, видео до 25 MB. Сайтът ги сервира автоматично като AVIF/WebP.</p>
                </form>
              ) : (
                <p className="text-sm text-ink-soft">Качването изисква Supabase Storage (bucket „media“). Дотогава сложете файловете в папка public/images и ги въведете като /images/име.jpg.</p>
              )}
            </Card>
          )}

          <Card title="Цени накратко">
            <ul className="text-sm">
              {offers.map((o) => <li key={o.id} className="flex justify-between py-1"><span>{o.title} {!o.active && <span className="text-ink-mute">(неактивен)</span>}</span><span>{formatMoney(o.priceMinor)}</span></li>)}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
