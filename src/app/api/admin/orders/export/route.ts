import { sql } from "@/lib/db/client";
import { adminFromRequest, auditLog } from "@/lib/auth/session";
import { orderStatusLabel, paymentStatusLabel, type OrderStatus, type PaymentStatus } from "@/lib/orders/status";

export const runtime = "nodejs";

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Защита от CSV/формула инжекция в Excel
  const safe = /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const u = await adminFromRequest("orders.export");
  if (!u) return new Response("Forbidden", { status: 403 });
  const p = new URL(req.url).searchParams;
  const from = p.get("from") || "2000-01-01";
  const to = p.get("to") || "2100-01-01";
  const rows = await sql()`select o.number, o.created_at, o.order_status, o.payment_status, o.payment_method,
      o.customer->>'firstName' as fn, o.customer->>'lastName' as ln, o.customer->>'phone' as phone, o.customer->>'email' as email,
      o.shipping->>'carrier' as carrier, o.shipping->>'deliveryType' as dt, o.shipping->>'city' as city,
      coalesce(o.shipping->>'officeName', o.shipping->>'address') as place,
      o.subtotal_minor, o.discount_minor, o.shipping_minor, o.cod_fee_minor, o.total_minor, o.discount_code,
      (select string_agg(title || ' x' || quantity, '; ') from order_items where order_id = o.id) as items,
      (select waybill from shipments where order_id = o.id order by created_at desc limit 1) as waybill
    from orders o where o.created_at >= ${from}::date and o.created_at < (${to}::date + 1) order by o.created_at desc`;
  const head = ["Номер", "Дата", "Статус", "Плащане", "Метод", "Име", "Фамилия", "Телефон", "Имейл", "Куриер", "Тип", "Град", "Офис/адрес", "Продукти", "Междинна", "Отстъпка", "Доставка", "Такса НП", "Общо", "Код", "Товарителница"];
  const eur = (m: unknown) => ((m as number) / 100).toFixed(2).replace(".", ",");
  const lines = rows.map((r) =>
    [
      r.number, new Date(r.created_at as string).toLocaleString("bg-BG"), orderStatusLabel[r.order_status as OrderStatus], paymentStatusLabel[r.payment_status as PaymentStatus],
      r.payment_method === "cod" ? "Наложен платеж" : "Карта", r.fn, r.ln, r.phone, r.email, r.carrier, r.dt === "office" ? "Офис" : "Адрес", r.city, r.place, r.items,
      eur(r.subtotal_minor), eur(r.discount_minor), eur(r.shipping_minor), eur(r.cod_fee_minor), eur(r.total_minor), r.discount_code, r.waybill,
    ].map(cell).join(";"),
  );
  await auditLog(u, "orders.export", "order", null, null, { from, to, count: rows.length });
  return new Response("﻿" + [head.map(cell).join(";"), ...lines].join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="porachki-${from}-${to}.csv"`, "Cache-Control": "no-store" },
  });
}
