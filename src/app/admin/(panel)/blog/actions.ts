"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, bool, str } from "@/lib/admin/flash";
import { uploadMedia } from "@/lib/admin/upload";
import { isValidSlug, slugify } from "@/lib/blog/slug";

const P = "/admin/blog";
const sofiaDay = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Sofia" });

export async function savePost(f: FormData) {
  const u = await requireAdmin("content.manage");
  const db = sql();
  const id = str(f, "id");
  const here = id ? `${P}/${id}` : `${P}/new`;

  const title = str(f, "title");
  if (!title) back(here, { err: "Заглавието е задължително" });
  const slug = slugify(str(f, "slug") || title);
  if (!isValidSlug(slug)) back(here, { err: "Адресът (slug) може да съдържа само малки латински букви, цифри и тирета" });
  const excerpt = str(f, "excerpt");
  const body = String(f.get("body") ?? "").replace(/\r\n?/g, "\n").trim();
  const status = str(f, "status") === "published" ? "published" : "draft";
  if (status === "published") {
    if (!excerpt) back(here, { err: "За публикуване попълнете кратко описание (то се показва в Google и в списъка)" });
    if (body.length < 300) back(here, { err: "Статията е твърде кратка за публикуване (поне 300 символа)" });
  }

  const dup = await db`select id from blog_posts where slug = ${slug} and id <> ${id || "00000000-0000-0000-0000-000000000000"}`;
  if (dup.length) back(here, { err: "Вече има статия с този адрес — променете го" });

  // Корица: качен файл има предимство пред въведен адрес
  let coverUrl = str(f, "coverUrl") || null;
  const file = f.get("cover");
  if (file instanceof File && file.size) {
    try {
      coverUrl = await uploadMedia(file);
    } catch (e) {
      back(here, { err: (e as Error).message });
    }
  }
  if (coverUrl && !/^(https:\/\/|\/(?!\/))/.test(coverUrl)) back(here, { err: "Адресът на корицата трябва да започва с https:// или /" });

  const [before] = id ? await db`select * from blog_posts where id = ${id}` : [];
  if (id && !before) back(P, { err: "Статията не е намерена" });

  // Дата на публикуване: минала/днешна = веднага; бъдеща = планирана за 09:00 българско време
  let publishedAt: Date | null = null;
  if (status === "published") {
    const day = str(f, "publishedDay");
    const existing = before?.published_at ? new Date(before.published_at as string) : null;
    if (existing && (!day || sofiaDay(existing) === day)) publishedAt = existing;
    else if (!day || day <= sofiaDay(new Date())) publishedAt = new Date();
    else {
      const [r] = await db`select ((${day}::date + time '09:00') at time zone 'Europe/Sofia') as t`;
      publishedAt = r.t as Date;
    }
  }

  const data = {
    slug,
    title,
    excerpt,
    body,
    cover_url: coverUrl,
    cover_alt: str(f, "coverAlt") || null,
    seo_title: str(f, "seoTitle") || null,
    seo_description: str(f, "seoDescription") || null,
    author: str(f, "author") || "Екипът на LoveZone",
    status,
    published_at: publishedAt,
  };

  let postId = id;
  if (id) {
    await db`update blog_posts set ${db(data as never)} where id = ${id}`;
    await auditLog(u, "blog.update", "blog_post", id, before ? { title: before.title, status: before.status, slug: before.slug } : null, { title, status, slug });
  } else {
    const [r] = await db`insert into blog_posts ${db(data as never)} returning id`;
    postId = r.id as string;
    await auditLog(u, "blog.create", "blog_post", postId, null, { title, status, slug });
  }
  revalidatePath("/", "layout");
  back(`${P}/${postId}`, { ok: status === "published" ? "Запазено и публикувано" : "Запазено като чернова (не се вижда в сайта)" });
}

export async function deletePost(f: FormData) {
  const u = await requireAdmin("content.manage");
  const id = str(f, "id");
  if (!bool(f, "confirm")) back(`${P}/${id}`, { err: "Отбележете потвърждение, за да изтриете статията" });
  const [before] = await sql()`delete from blog_posts where id = ${id} returning title, slug, status`;
  await auditLog(u, "blog.delete", "blog_post", id, before ?? null, null);
  revalidatePath("/", "layout");
  back(P, { ok: "Статията е изтрита" });
}
