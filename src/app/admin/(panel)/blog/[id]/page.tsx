import { notFound } from "next/navigation";
import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { renderMarkdown } from "@/lib/blog/markdown";
import { uploadsConfigured } from "@/lib/admin/upload";
import { Btn, Card, Check, Flash, Input, LinkBtn, PageHead, Select, Textarea } from "@/components/admin/ui";
import { deletePost, savePost } from "../actions";

const GUIDE = `## Заглавие на раздел
Обикновен абзац. **удебелено**, *курсив*, [връзка към страница](/produkt).

### По-малко заглавие
- точка в списък
- още една точка

1. номериран списък
2. втора стъпка

> Цитат или важна мисъл

![описание на снимката](https://адрес-на-снимка.jpg)`;

export default async function EditPost({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("content.manage");
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === "new";
  let p: Record<string, unknown> | undefined;
  if (!isNew) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
    [p] = await sql()`select * from blog_posts where id = ${id}`;
    if (!p) notFound();
  }
  const published = p?.published_at ? new Date(p.published_at as string).toLocaleDateString("sv-SE", { timeZone: "Europe/Sofia" }) : "";
  const live = p?.status === "published" && p.published_at && new Date(p.published_at as string) <= new Date();

  return (
    <>
      <PageHead
        title={isNew ? "Нова статия" : "Редакция на статия"}
        actions={
          <>
            {live && <LinkBtn href={`/blog/${p!.slug}`}>Виж в сайта ↗</LinkBtn>}
            <LinkBtn href="/admin/blog">Всички статии</LinkBtn>
          </>
        }
      />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <form action={savePost} encType="multipart/form-data" className="space-y-6">
          {!isNew && <input type="hidden" name="id" value={id} />}
          <Card title="Съдържание">
            <div className="space-y-3">
              <Input label="Заглавие" name="title" required maxLength={120} defaultValue={(p?.title as string) ?? ""} hint="Включете думата, която хората търсят (напр. „идеи за вечер за двойки“)." />
              <Input label="Адрес (slug)" name="slug" maxLength={80} defaultValue={(p?.slug as string) ?? ""} hint="Празно = автоматично от заглавието, на латиница. След публикуване не го сменяйте, за да не се чупят връзките." />
              <Textarea label="Кратко описание (до 160 символа)" name="excerpt" rows={2} maxLength={200} defaultValue={(p?.excerpt as string) ?? ""} hint="Показва се в списъка и като описание в Google." />
              <Textarea label="Текст на статията" name="body" rows={22} className="font-mono text-[13px]" defaultValue={(p?.body as string) ?? ""} />
            </div>
          </Card>
          <Card title="Корица">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Адрес на изображение" name="coverUrl" defaultValue={(p?.cover_url as string) ?? ""} placeholder="https://…" />
              <Input label="Описание на изображението (alt)" name="coverAlt" defaultValue={(p?.cover_alt as string) ?? ""} />
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-ink-soft">Или качете файл (JPG, PNG, WebP до 6 MB)</span>
                <input type="file" name="cover" accept="image/jpeg,image/png,image/webp" disabled={!uploadsConfigured()} className="text-sm" />
                {!uploadsConfigured() && <span className="mt-1 block text-[11px] text-ink-mute">Качването изисква Supabase Storage (NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY). Дотогава поставете готов адрес.</span>}
              </label>
            </div>
          </Card>
          <Card title="SEO (по желание)">
            <div className="space-y-3">
              <Input label="Title за Google (≤ 60 символа)" name="seoTitle" maxLength={70} defaultValue={(p?.seo_title as string) ?? ""} hint="Празно = заглавието на статията." />
              <Input label="Meta description (≤ 155 символа)" name="seoDescription" maxLength={170} defaultValue={(p?.seo_description as string) ?? ""} hint="Празно = краткото описание." />
            </div>
          </Card>
          <Card title="Публикуване">
            <div className="grid gap-3 sm:grid-cols-3">
              <Select label="Статус" name="status" defaultValue={(p?.status as string) ?? "draft"}>
                <option value="draft">Чернова (не се вижда)</option>
                <option value="published">Публикувана</option>
              </Select>
              <Input label="Дата на публикуване" name="publishedDay" type="date" defaultValue={published} hint="Бъдеща дата = планирана за 09:00 ч." />
              <Input label="Автор" name="author" defaultValue={(p?.author as string) ?? "Екипът на LoveZone"} />
            </div>
            <div className="mt-5 flex justify-end"><Btn>Запази</Btn></div>
          </Card>
        </form>

        <div className="space-y-6">
          <Card title="Как се форматира текстът">
            <pre className="whitespace-pre-wrap rounded-soft bg-cream p-3 text-[12px] leading-5">{GUIDE}</pre>
            <p className="mt-3 text-xs text-ink-mute">Суров HTML не се поддържа — така текстът е безопасен.</p>
          </Card>
          {!isNew && (
            <Card title="Изтриване">
              <form action={deletePost} className="space-y-3">
                <input type="hidden" name="id" value={id} />
                <Check label="Потвърждавам, че искам да изтрия статията" name="confirm" />
                <Btn variant="danger">Изтрий</Btn>
              </form>
              <p className="mt-3 text-xs text-ink-mute">Изтриването е окончателно. За временно скриване сменете статуса на „Чернова“.</p>
            </Card>
          )}
        </div>
      </div>

      {p && (
        <Card title="Преглед на последно запазеното" className="mt-6">
          <div className="mx-auto max-w-2xl text-[16px] leading-8">
            <h2 className="font-serif text-[2.2rem] leading-tight">{p.title as string}</h2>
            {renderMarkdown((p.body as string) || "")}
          </div>
        </Card>
      )}
    </>
  );
}
