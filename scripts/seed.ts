// Първоначални данни: продукт, пакети, наличност, съдържание и настройки (само ако липсват).
// Използване: npm run db:seed
import postgres from "postgres";
import { blogSeed } from "../src/data/blog-seed";
import { defaultContent, defaultOffers, defaultProduct, defaultSettings } from "../src/data/defaults";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Липсва DATABASE_URL в .env.local");
  process.exit(1);
}
const db = postgres(url, { prepare: false, max: 1, onnotice: () => {} });

(async () => {
  await db.begin(async (tx) => {
    const p = defaultProduct;
    await tx`insert into products (id, slug, name, full_name, headline, subhead, description, min_age, images, video, gtin, content_confirmed, seo_title, seo_description)
      values (${p.id}, ${p.slug}, ${p.name}, ${p.fullName}, ${p.headline}, ${p.subhead}, ${p.description}, ${p.minAge}, ${tx.json(p.images)}, ${p.video ? tx.json(p.video) : null},
              ${p.gtin}, false, ${p.seoTitle}, ${p.seoDescription})
      on conflict (id) do nothing`;
    for (const o of defaultOffers)
      await tx`insert into product_offers (id, product_id, code, title, short, description, units, price_minor, compare_at_minor, sku, badge, active, sort_order)
        values (${o.id}, ${p.id}, ${o.code}, ${o.title}, ${o.short}, ${o.description}, ${o.units}, ${o.priceMinor}, ${o.compareAtMinor}, ${o.sku}, ${o.badge}, ${o.active}, ${o.sortOrder})
        on conflict (id) do nothing`;
    await tx`insert into inventory (product_id, stock, low_stock_threshold, track_stock) values (${p.id}, 0, 10, false) on conflict do nothing`;
    for (const [k, v] of Object.entries(defaultSettings))
      await tx`insert into site_settings (key, value) values (${k}, ${tx.json(v as never)}) on conflict (key) do nothing`;
    for (const [k, v] of Object.entries(defaultContent))
      await tx`insert into content_blocks (key, value) values (${k}, ${tx.json(v as never)}) on conflict (key) do nothing`;
    // Блог: 20 готови статии като чернови (добавят се само липсващите slug-ове; редактираното не се пипа)
    for (const b of blogSeed)
      await tx`insert into blog_posts (slug, title, excerpt, body, cover_alt, seo_title, seo_description, author, status)
        values (${b.slug}, ${b.title}, ${b.excerpt}, ${b.body}, ${b.coverAlt}, ${b.seoTitle}, ${b.seoDescription}, ${b.author}, 'draft')
        on conflict (slug) do nothing`;
  });
  console.log("Готово: черновите данни са заредени. Редактирайте ги от /admin.");
  await db.end();
})().catch(async (e) => {
  console.error("Грешка:", e.message);
  await db.end();
  process.exit(1);
});
