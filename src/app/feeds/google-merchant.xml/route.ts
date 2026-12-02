import { getStore } from "@/lib/content/store";
import { siteUrl } from "@/lib/seo/site-url";
import { productPath } from "@/lib/catalog/paths";

export const dynamic = "force-dynamic"; // не се предварително рендерира при билд (режимът се сменя от админ панела)

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const price = (minor: number) => `${(minor / 100).toFixed(2)} EUR`;
const abs = (p: string) => new URL(p, siteUrl()).toString();

// Продуктов feed за Google Merchant Center (RSS 2.0 + g: пространство). Само в режим „На живо“ и при потвърдени текстове —
// иначе Google би получил чернови/примерни данни.
export async function GET() {
  const store = await getStore();
  const { settings } = store;
  const entries = store.catalog.filter((c) => c.product.contentConfirmed);
  if (settings.store.mode !== "live" || !entries.length) return new Response("Feed-ът не е активен", { status: 404 });

  const sh = settings.shipping;
  const enabled = Object.values(sh.carriers).filter((c) => c.enabled);
  const cheapest = enabled.length ? Math.min(...enabled.map((c) => c.officeMinor)) : null;
  // Един (основният) пакет на продукт: всички пакети сочат към една страница, а Merchant Center иска цената във feed-а
  // да съвпада с цената на страницата, към която сочи линкът.
  const items = entries
    .flatMap(({ product, offers, inventory }) => offers.filter((o) => o.active).slice(0, 1).map((o) => ({ product, inventory, o })))
    .map(({ product, inventory, o }) => {
      const inStock = !inventory.trackStock || inventory.stock > 0;
      const onSale = o.compareAtMinor !== null && o.compareAtMinor > o.priceMinor;
      const shipping =
        sh.confirmed && cheapest !== null
          ? `<g:shipping><g:country>BG</g:country><g:service>Куриер до офис</g:service><g:price>${price(sh.freeOverMinor !== null && o.priceMinor >= sh.freeOverMinor ? 0 : cheapest)}</g:price></g:shipping>`
          : "";
      return `    <item>
      <g:id>${esc(o.sku)}</g:id>
      <g:title>${esc((o.title === product.name ? product.fullName : `${product.name} — ${o.title}`).slice(0, 150))}</g:title>
      <g:description>${esc((o.description || product.subhead).slice(0, 4900))}</g:description>
      <g:link>${esc(abs(product.id === store.product.id ? "/" : productPath(product.slug, store.product.slug)))}</g:link>
      <g:image_link>${esc(abs(product.images[0]?.src ?? "/images/og.jpg"))}</g:image_link>
${product.images.slice(1, 10).map((i) => `      <g:additional_image_link>${esc(abs(i.src))}</g:additional_image_link>`).join("\n")}
      <g:availability>${inStock ? "in_stock" : "out_of_stock"}</g:availability>
      <g:price>${price(onSale ? o.compareAtMinor! : o.priceMinor)}</g:price>${onSale ? `\n      <g:sale_price>${price(o.priceMinor)}</g:sale_price>` : ""}
      <g:condition>new</g:condition>
      <g:brand>LoveZone</g:brand>
${product.gtin ? `      <g:gtin>${esc(product.gtin)}</g:gtin>` : "      <g:identifier_exists>no</g:identifier_exists>"}
      <g:google_product_category>Toys &amp; Games &gt; Games &gt; Board Games</g:google_product_category>
      <g:product_type>Настолни игри за двойки</g:product_type>${product.minAge && product.minAge >= 18 ? "\n      <g:adult>yes</g:adult>" : ""}
${shipping ? `      ${shipping}\n` : ""}    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>LoveZone</title>
    <link>${esc(siteUrl())}</link>
    <description>LoveZone — настолна игра за двойки</description>
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=3600" } });
}
