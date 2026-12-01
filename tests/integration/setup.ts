// Интеграционните тестове работят срещу ИСТИНСКИ Postgres (локален или отделен тестов Supabase проект).
// НИКОГА не ги пускайте срещу production базата — схемата се изтрива.
import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import postgres from "postgres";
import { defaultContent, defaultOffers, defaultProduct, defaultSettings } from "@/data/defaults";

export const TEST_URL = process.env.TEST_DATABASE_URL;

export async function resetDb() {
  if (!TEST_URL) throw new Error("Задайте TEST_DATABASE_URL (отделна тестова база!)");
  process.env.DATABASE_URL = TEST_URL;
  const db = postgres(TEST_URL, { max: 1, onnotice: () => {} });
  await db.unsafe("drop schema if exists public cascade; create schema public; grant all on schema public to public;");
  const dir = join(process.cwd(), "supabase", "migrations");
  for (const f of readdirSync(dir).sort()) await db.unsafe(readFileSync(join(dir, f), "utf8"));
  const p = defaultProduct;
  await db`insert into products (id, slug, name, full_name, subhead, images) values (${p.id}, ${p.slug}, ${p.name}, ${p.fullName}, ${p.subhead}, ${db.json(p.images)})`;
  for (const o of defaultOffers)
    await db`insert into product_offers (id, product_id, code, title, short, units, price_minor, compare_at_minor, sku, active, sort_order)
      values (${o.id}, ${p.id}, ${o.code}, ${o.title}, ${o.short}, ${o.units}, ${o.priceMinor}, ${o.compareAtMinor}, ${o.sku}, true, ${o.sortOrder})`;
  await db`insert into inventory (product_id, stock, track_stock) values (${p.id}, 5, true)`;
  for (const [k, v] of Object.entries(defaultSettings)) await db`insert into site_settings (key, value) values (${k}, ${db.json(v as never)})`;
  for (const [k, v] of Object.entries(defaultContent)) await db`insert into content_blocks (key, value) values (${k}, ${db.json(v as never)})`;
  await db`insert into courier_offices (carrier, code, name, city, kind, search) values ('econt', '1234', 'Младост 1', 'София', 'office', 'софия младост 1 1234')`;
  await db.end();
}
