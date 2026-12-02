"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, bool, int, str } from "@/lib/admin/flash";
import { isValidSlug, slugify } from "@/lib/blog/slug";
import { ensureCatalogTables } from "@/lib/catalog/schema";

const P = "/admin/categories";

export async function saveCategory(f: FormData) {
  const u = await requireAdmin("catalog.manage");
  await ensureCatalogTables();
  const db = sql();
  const id = str(f, "id");
  const name = str(f, "name");
  if (!name) back(P, { err: "Името е задължително" });
  const slug = (str(f, "slug") || slugify(name)).toLowerCase();
  if (!isValidSlug(slug)) back(P, { err: "Адресът е с малки латински букви, цифри и тирета" });
  const image = str(f, "image");
  if (image && !/^(\/|https:\/\/)/.test(image)) back(P, { err: "Адресът на снимката трябва да започва с / или https://" });
  const parentId = str(f, "parentId") || null;
  if (parentId && parentId === id) back(P, { err: "Категорията не може да е подкатегория на самата себе си" });
  if (parentId) {
    const [par] = await db`select id, parent_id from categories where id = ${parentId}`;
    if (!par) back(P, { err: "Избраната основна категория не съществува" });
    // Две нива: подкатегория не може да има свои подкатегории
    if (par.parent_id) back(P, { err: "Подкатегориите са само на едно ниво. Изберете основна категория." });
    if (id) {
      const [kids] = await db`select count(*)::int as n from categories where parent_id = ${id}`;
      if (kids.n as number) back(P, { err: "Тази категория има подкатегории и не може сама да стане подкатегория." });
    }
  }
  const data = {
    name,
    slug,
    parent_id: parentId,
    description: str(f, "description"),
    image,
    seo_title: str(f, "seoTitle") || null,
    seo_description: str(f, "seoDescription") || null,
    sort_order: int(f, "sortOrder") || 0,
    active: bool(f, "active"),
  };
  try {
    if (id) {
      const [before] = await db`select * from categories where id = ${id}`;
      await db`update categories set ${db(data as never)} where id = ${id}`;
      await auditLog(u, "category.update", "category", id, before, data);
    } else {
      const [r] = await db`insert into categories ${db(data as never)} returning id`;
      await auditLog(u, "category.create", "category", r.id as string, null, data);
    }
  } catch (e) {
    if ((e as { code?: string }).code === "23505") back(P, { err: "Този адрес вече се ползва от друга категория" });
    throw e;
  }
  revalidatePath("/", "layout");
  back(P, { ok: id ? "Категорията е запазена" : "Категорията е добавена" });
}

export async function deleteCategory(f: FormData) {
  const u = await requireAdmin("catalog.manage");
  await ensureCatalogTables();
  const db = sql();
  const id = str(f, "id");
  const [before] = await db`select * from categories where id = ${id}`;
  if (!before) back(P, { err: "Категорията не е намерена" });
  // Продуктите остават (без категория), подкатегориите стават основни
  await db`delete from categories where id = ${id}`;
  await auditLog(u, "category.delete", "category", id, before, null);
  revalidatePath("/", "layout");
  back(P, { ok: "Категорията е изтрита. Продуктите ѝ остават без категория." });
}
