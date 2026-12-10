import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import Link from "next/link";
import { mapCategory, mapOffer, mapProduct } from "@/lib/content/store";
import { ensureCatalogTables } from "@/lib/catalog/schema";
import { formatMoney } from "@/lib/money";
import { GalleryField, ImageField } from "@/components/admin/ImageField";
import { Badge, Btn, Card, Check, Flash, Input, PageHead, Select, Textarea, fmtDate } from "@/components/admin/ui";
import { adjustStock, createProduct, inventorySettings, saveOffer, saveProduct } from "./actions";

const eur = (m: number | null) => (m === null ? "" : (m / 100).toFixed(2).replace(".", ","));

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; p?: string }> }) {
  const u = await requireAdmin("inventory.manage");
  const sp = await searchParams;
  const db = sql();
  await ensureCatalogTables();
  const all = await db`select id, name, active, sort_order from products order by sort_order, created_at`;
  if (!all.length) return <p>Няма продукт. Пуснете npm run db:seed.</p>;
  const pickedId = all.some((x) => x.id === sp.p) ? sp.p! : (all[0].id as string);
  const [pr] = await db`select * from products where id = ${pickedId}`;
  const p = mapProduct(pr);
  const cats = (await db`select * from categories order by sort_order, name`).map(mapCategory);
  const offers = (await db`select * from product_offers where product_id = ${p.id} order by sort_order`).map(mapOffer);
  const [inv] = await db`select * from inventory where product_id = ${p.id}`;
  const moves = await db`select m.*, a.email from stock_movements m left join admin_users a on a.id = m.actor_id where m.product_id = ${p.id} order by m.created_at desc limit 15`;
  const catalog = can(u.role, "catalog.manage");

  return (
    <>
      <PageHead title="Продукти и пакети" />
      <Flash ok={sp.ok} err={sp.err} />
      <nav aria-label="Продукти" className="mb-6 flex flex-wrap items-center gap-2">
        {all.map((x) => (
          <Link key={x.id as string} href={`/admin/products?p=${x.id}`} aria-current={x.id === p.id ? "page" : undefined}
            className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm ${x.id === p.id ? "border-wine bg-wine text-white" : "border-cream-line bg-cream-deep text-ink-soft hover:border-wine/50"}`}>
            {x.name as string}{!x.active && <Badge>чернова</Badge>}
          </Link>
        ))}
        {catalog && (
          <form action={createProduct} className="flex w-full items-end gap-2 sm:ml-auto sm:w-auto [&>label]:min-w-0 [&>label]:flex-1">
            <Input label="Нов продукт" name="name" placeholder="Име на продукта" required />
            <Btn variant="ghost">Добави</Btn>
          </form>
        )}
      </nav>
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          {catalog && (
            <Card title="Продукт">
              <form action={saveProduct} className="space-y-4">
                <input type="hidden" name="id" value={p.id} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Select label="Категория" name="categoryId" defaultValue={p.categoryId ?? ""}>
                    <option value="">Без категория</option>
                    {cats.map((c) => <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}</option>)}
                  </Select>
                  <Input label="Адрес на страницата (slug)" name="slug" defaultValue={p.slug} hint="Напр. моят-продукт → /produkt/moyat-produkt. Водещият продукт е на /produkt." required />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Кратко име" name="name" defaultValue={p.name} required />
                  <Input label="Пълно име (за SEO и Schema)" name="fullName" defaultValue={p.fullName} required />
                </div>
                <Input label="Текст в картата в магазина (1 изречение)" name="shortText" defaultValue={p.shortText} maxLength={140} />
                <Textarea label="Кратко описание (под заглавието)" name="subhead" defaultValue={p.subhead} rows={3} />
                <Textarea label="Подробно описание (по желание; абзаците се разделят с празен ред)" name="description" defaultValue={p.description} rows={6} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Минимална възраст" name="minAge" type="number" defaultValue={p.minAge ?? ""} />
                  <Input label="GTIN / баркод (само ако е реален)" name="gtin" defaultValue={p.gtin ?? ""} />
                </div>
                <GalleryField label="Снимки" name="images" defaultValue={p.images.map((i) => ({ src: i.src, alt: i.alt }))} hint="Първата снимка е основната. Препоръчително във формат 4:5 (например 1600×2000 px). Всяка снимка се смалява автоматично." />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Видео (MP4/WebM адрес, по желание)" name="videoSrc" defaultValue={p.video?.src ?? ""} />
                  <ImageField label="Постер на видеото" name="videoPoster" defaultValue={p.video?.poster ?? ""} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="SEO заглавие (≤ 60 символа)" name="seoTitle" maxLength={70} defaultValue={p.seoTitle ?? ""} />
                  <Input label="SEO описание (≤ 155 символа)" name="seoDescription" maxLength={170} defaultValue={p.seoDescription ?? ""} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Ред в магазина (по-малко = по-напред)" name="sortOrder" type="number" defaultValue={p.sortOrder} />
                  <div className="flex flex-col justify-end gap-2">
                    <Check label="Активен (видим в магазина)" name="active" defaultChecked={pr.active as boolean} />
                    <Check label="Сексуално внушаващ продукт (за Google: adult=yes, ограничава показването)" name="adultContent" defaultChecked={p.adultContent} />
                    <Check label="Потвърждавам, че текстовете и характеристиките отговарят на реалния продукт" name="contentConfirmed" defaultChecked={p.contentConfirmed} />
                  </div>
                </div>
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
                    <input type="hidden" name="productId" value={p.id} />
                    {!o && <div className="sm:col-span-6"><p className="text-sm font-medium">Нов пакет</p></div>}
                    {!o && <div className="sm:col-span-2"><Input label="Код (латиница)" name="code" required /></div>}
                    <div className="sm:col-span-2"><Input label="Име" name="title" defaultValue={o?.title} required /></div>
                    <div className="sm:col-span-2"><Input label="Кратко (напр. „2 игри“)" name="short" defaultValue={o?.short} /></div>
                    <div className={o ? "sm:col-span-2" : "sm:col-span-6"}><Input label="SKU" name="sku" defaultValue={o?.sku} required /></div>
                    <div className="sm:col-span-6"><Input label="Описание" name="description" defaultValue={o?.description} /></div>
                    <div className="sm:col-span-1"><Input label="Цена €" name="price" defaultValue={eur(o?.priceMinor ?? null)} required inputMode="decimal" /></div>
                    <div className="sm:col-span-1"><Input label="Стара цена €" name="compareAt" defaultValue={eur(o?.compareAtMinor ?? null)} inputMode="decimal" /></div>
                    <div className="sm:col-span-1"><Input label="Бройки в пакета" name="units" type="number" min={1} defaultValue={o?.units ?? 1} /></div>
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
            <p className="font-serif text-4xl tabular-nums">{inv?.stock ?? 0} <span className="text-base text-ink-mute">бр.</span></p>
            <p className="mt-1 text-xs text-ink-mute">Пакетите изписват от наличността броя бройки в тях. {inv?.track_stock ? "Следи се." : "НЕ се следи — продажбите не се ограничават."}</p>
            <form action={inventorySettings} className="mt-4 flex flex-wrap items-end gap-3">
              <input type="hidden" name="productId" value={p.id} />
              <Check label="Следи наличността" name="trackStock" defaultChecked={Boolean(inv?.track_stock)} />
              <div className="w-28"><Input label="Ниска при ≤" name="low" type="number" defaultValue={inv?.low_stock_threshold ?? 10} /></div>
              <Btn variant="ghost">Запази</Btn>
            </form>
            <form action={adjustStock} className="mt-4 grid grid-cols-[100px_1fr_auto] items-end gap-2 border-t border-cream-line pt-4">
              <input type="hidden" name="productId" value={p.id} />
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
