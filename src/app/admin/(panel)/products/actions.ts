"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, bool, int, str } from "@/lib/admin/flash";
import { parseMoney } from "@/lib/money";
import { isValidSlug, slugify } from "@/lib/blog/slug";
import { ensureCatalogTables } from "@/lib/catalog/schema";

const P = "/admin/products";
const at = (id: string) => `${P}?p=${id}`;

export async function createProduct(f: FormData) {
  const u = await requireAdmin("catalog.manage");
  await ensureCatalogTables();
  const db = sql();
  const name = str(f, "name");
  if (!name) back(P, { err: "Въведете име на продукта" });
  const base = slugify(name) || "produkt";
  let slug = base;
  for (let n = 2; (await db`select 1 from products where slug = ${slug}`).length; n++) slug = `${base}-${n}`;
  const [last] = await db`select coalesce(max(sort_order), 0) + 1 as n from products`;
  const [r] = await db.begin(async (tx) => {
    // Нов продукт е чернова (скрит), докато не се добавят снимка и пакет и не се включи „Активен“
    const [pr] = await tx`insert into products (slug, name, full_name, active, sort_order) values (${slug}, ${name}, ${name}, false, ${last.n as number}) returning id`;
    await tx`insert into inventory (product_id, stock, track_stock) values (${pr.id as string}, 0, false)`;
    return [pr];
  });
  await auditLog(u, "product.create", "product", r.id as string, null, { name, slug });
  revalidatePath("/", "layout");
  back(at(r.id as string), { ok: "Продуктът е създаден като чернова. Добавете снимки и пакет, после го активирайте." });
}

export async function saveProduct(f: FormData) {
  const u = await requireAdmin("catalog.manage");
  const db = sql();
  const id = str(f, "id");
  const images = str(f, "images")
    .split("\n")
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter(([src]) => src)
    .map(([src, alt]) => ({ src, alt: alt ?? "" }));
  const P0 = at(id);
  if (images.some((i) => !/^(\/|https:\/\/)/.test(i.src))) back(P0, { err: "Адресите на снимките трябва да започват с / или https://" });
  if (images.some((i) => !i.alt)) back(P0, { err: "Всяка снимка трябва да има описание (alt) след „|“" });
  const video = str(f, "videoSrc") ? { src: str(f, "videoSrc"), poster: str(f, "videoPoster") || images[0]?.src || "" } : null;
  const [before] = await db`select * from products where id = ${id}`;
  if (!before) back(P, { err: "Продуктът не е намерен" });
  await ensureCatalogTables();
  const after = {
    name: str(f, "name"),
    full_name: str(f, "fullName"),
    subhead: str(f, "subhead"),
    description: str(f, "description"),
    min_age: str(f, "minAge") ? int(f, "minAge") : null,
    images: db.json(images),
    video: video ? db.json(video) : null,
    gtin: str(f, "gtin") || null,
    content_confirmed: bool(f, "contentConfirmed"),
    seo_title: str(f, "seoTitle") || null,
    seo_description: str(f, "seoDescription") || null,
    slug: str(f, "slug").toLowerCase() || (before.slug as string),
    short_text: str(f, "shortText"),
    category_id: str(f, "categoryId") || null,
    sort_order: int(f, "sortOrder") || 0,
    active: bool(f, "active"),
    adult_content: bool(f, "adultContent"),
  };
  if (!after.name || !after.full_name) back(P0, { err: "Името е задължително" });
  if (!isValidSlug(after.slug)) back(P0, { err: "Адресът (slug) е с малки латински букви, цифри и тирета" });
  if (!after.active && before.active) {
    const [others] = await db`select count(*)::int as n from products where active and id <> ${id}`;
    if (!(others.n as number)) back(P0, { err: "Поне един продукт трябва да е активен" });
  }
  if (after.active) {
    const [offs] = await db`select count(*)::int as n from product_offers where product_id = ${id} and active`;
    if (!(offs.n as number)) back(P0, { err: "За да е активен, продуктът има нужда от поне един активен пакет" });
    if (!images.length) back(P0, { err: "За да е активен, продуктът има нужда от поне една снимка" });
  }
  try {
    await db`update products set ${db(after as never)}, updated_at = now() where id = ${id}`;
  } catch (e) {
    if ((e as { code?: string }).code === "23505") back(P0, { err: "Този адрес (slug) вече се ползва от друг продукт" });
    throw e;
  }
  await auditLog(u, "product.update", "product", id, before, { ...after, images, video });
  revalidatePath("/", "layout");
  back(P0, { ok: "Продуктът е запазен" });
}

export async function saveOffer(f: FormData) {
  const u = await requireAdmin("catalog.manage");
  const db = sql();
  const id = str(f, "id");
  const productId = str(f, "productId");
  const P = at(productId);
  const price = parseMoney(str(f, "price"));
  const compare = str(f, "compareAt") ? parseMoney(str(f, "compareAt")) : null;
  if (price === null) back(P, { err: "Невалидна цена" });
  if (str(f, "compareAt") && (compare === null || compare <= price!)) back(P, { err: "Старата цена трябва да е по-висока от новата" });
  const data = {
    title: str(f, "title"),
    short: str(f, "short"),
    description: str(f, "description"),
    units: Math.max(1, int(f, "units") || 1),
    price_minor: price,
    compare_at_minor: compare,
    sku: str(f, "sku").toUpperCase(),
    badge: str(f, "badge") || null,
    active: bool(f, "active"),
    sort_order: int(f, "sortOrder") || 0,
  };
  if (!data.title || !data.sku) back(P, { err: "Име и SKU са задължителни" });
  try {
    if (id) {
      const [before] = await db`select * from product_offers where id = ${id}`;
      await db`update product_offers set ${db(data as never)} where id = ${id}`;
      await auditLog(u, "offer.update", "offer", id, before, data);
    } else {
      const code = str(f, "code").toLowerCase();
      if (!/^[a-z0-9-]{2,30}$/.test(code)) back(P, { err: "Кодът е 2–30 малки латински букви/цифри" });
      const [p] = await db`select id from products where id = ${productId}`;
      if (!p) back(P, { err: "Продуктът не е намерен" });
      const [r] = await db`insert into product_offers ${db({ ...data, code, product_id: p.id } as never)} returning id`;
      await auditLog(u, "offer.create", "offer", r.id as string, null, { ...data, code });
    }
  } catch (e) {
    if ((e as { code?: string }).code === "23505") back(P, { err: "Този код или SKU вече съществува" });
    throw e;
  }
  revalidatePath("/", "layout");
  back(P, { ok: "Пакетът е запазен" });
}

export async function adjustStock(f: FormData) {
  const u = await requireAdmin("inventory.manage");
  const db = sql();
  const delta = int(f, "delta");
  const reason = str(f, "reason");
  const productId = str(f, "productId");
  const P = at(productId);
  if (!Number.isInteger(delta) || delta === 0) back(P, { err: "Въведете количество (напр. 50 или -3)" });
  if (!reason) back(P, { err: "Посочете причина за корекцията" });
  await db.begin(async (tx) => {
    const [p] = await tx`select product_id, stock from inventory where product_id = ${productId} for update`;
    if (p.stock + delta < 0) throw new Error("negative");
    const [after] = await tx`update inventory set stock = stock + ${delta}, updated_at = now() where product_id = ${p.product_id as string} returning stock`;
    await tx`insert into stock_movements (product_id, delta, reason, actor_id, note, stock_after) values (${p.product_id as string}, ${delta}, 'manual', ${u.id}, ${reason}, ${after.stock as number})`;
    await tx`insert into audit_logs (actor_id, actor_email, action, entity, entity_id, before, after)
      values (${u.id}, ${u.email}, 'inventory.adjust', 'inventory', ${p.product_id as string}, ${tx.json({ stock: p.stock as number })}, ${tx.json({ stock: after.stock as number, reason })})`;
  }).catch((e) => {
    if ((e as Error).message === "negative") back(P, { err: "Наличността не може да стане отрицателна" });
    throw e;
  });
  revalidatePath("/", "layout");
  back(P, { ok: "Наличността е коригирана" });
}

export async function inventorySettings(f: FormData) {
  const u = await requireAdmin("inventory.manage");
  const db = sql();
  const productId = str(f, "productId");
  const P = at(productId);
  const data = { track_stock: bool(f, "trackStock"), low_stock_threshold: Math.max(0, int(f, "low") || 0) };
  await db`update inventory set ${db(data as never)} where product_id = ${productId}`;
  await auditLog(u, "inventory.settings", "inventory", productId, null, data);
  revalidatePath("/", "layout");
  back(P, { ok: "Настройките за наличност са запазени" });
}
