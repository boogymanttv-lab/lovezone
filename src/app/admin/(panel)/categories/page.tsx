import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { mapCategory } from "@/lib/content/store";
import { ensureCatalogTables } from "@/lib/catalog/schema";
import { ImageField } from "@/components/admin/ImageField";
import { Badge, Btn, Card, Check, Flash, Input, PageHead, Select, Textarea } from "@/components/admin/ui";
import { deleteCategory, saveCategory } from "./actions";

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("catalog.manage");
  const sp = await searchParams;
  await ensureCatalogTables();
  const db = sql();
  const cats = (await db`select * from categories order by sort_order, name`).map(mapCategory);
  const counts = new Map((await db`select category_id, count(*)::int as n from products where category_id is not null group by category_id`).map((r) => [r.category_id as string, r.n as number]));
  const tops = cats.filter((c) => !c.parentId);
  const ordered = tops.flatMap((t) => [t, ...cats.filter((c) => c.parentId === t.id)]);

  const form = (c: (typeof cats)[number] | null) => (
    <form action={saveCategory} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="id" value={c?.id ?? ""} />
      <Input label="Име" name="name" defaultValue={c?.name} required />
      <Input label="Адрес (slug)" name="slug" defaultValue={c?.slug} hint="Празно = от името. Страницата е /kategoria/адрес" />
      <Select label="Основна категория" name="parentId" defaultValue={c?.parentId ?? ""}>
        <option value="">— (това е основна категория)</option>
        {tops.filter((t) => t.id !== c?.id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </Select>
      <Input label="Ред (по-малко = по-напред)" name="sortOrder" type="number" defaultValue={c?.sortOrder ?? 0} />
      <div className="sm:col-span-2"><Textarea label="Описание (показва се на страницата на категорията)" name="description" defaultValue={c?.description} rows={3} /></div>
      <div className="sm:col-span-2"><ImageField label="Снимка на категорията (по желание)" name="image" defaultValue={c?.image ?? ""} /></div>
      <Input label="SEO заглавие" name="seoTitle" maxLength={70} defaultValue={c?.seoTitle ?? ""} />
      <Input label="SEO описание" name="seoDescription" maxLength={170} defaultValue={c?.seoDescription ?? ""} />
      <div className="flex items-center justify-between gap-3 sm:col-span-2">
        <Check label="Активна (видима)" name="active" defaultChecked={c?.active ?? true} />
        <div className="flex gap-2">
          <Btn variant={c ? "ghost" : "primary"}>{c ? "Запази" : "Добави категория"}</Btn>
        </div>
      </div>
    </form>
  );

  return (
    <>
      <PageHead title="Категории" sub="Един продукт е в една категория. Подкатегориите са на едно ниво под основна категория." />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card title="Нова категория">{form(null)}</Card>
        <div className="space-y-4">
          {ordered.length === 0 && <p className="text-sm text-ink-mute">Все още няма категории. Продуктите се показват в магазина и без категория.</p>}
          {ordered.map((c) => (
            <Card key={c.id} title={`${c.parentId ? "↳ " : ""}${c.name}`} actions={<span className="flex items-center gap-2">{!c.active && <Badge>скрита</Badge>}<Badge tone="gold">{counts.get(c.id) ?? 0} продукта</Badge></span>}>
              {form(c)}
              <form action={deleteCategory} className="mt-3 border-t border-cream-line pt-3">
                <input type="hidden" name="id" value={c.id} />
                <Btn variant="danger">Изтрий категорията</Btn>
              </form>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
