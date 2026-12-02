import "server-only";
import type { Tx } from "@/lib/db/client";

// Връща наличността и освобождава кода за отстъпка при отказана/неплатена поръчка (в транзакция)
export async function releaseOrderResources(tx: Tx, orderId: string, reason: string, actorId: string | null = null) {
  const items = await tx`select oi.units, oi.quantity, po.product_id from order_items oi join product_offers po on po.id = oi.offer_id where oi.order_id = ${orderId}`;
  const byProduct = new Map<string, number>();
  for (const i of items) byProduct.set(i.product_id as string, (byProduct.get(i.product_id as string) ?? 0) + (i.units as number) * (i.quantity as number));
  for (const [productId, units] of byProduct) {
    const [inv] = await tx`select track_stock from inventory where product_id = ${productId} for update`;
    if (!inv?.track_stock) continue;
    const already = await tx`select 1 from stock_movements where order_id = ${orderId} and product_id = ${productId} and reason = 'cancel' limit 1`;
    if (already.length) continue;
    const [after] = await tx`update inventory set stock = stock + ${units}, updated_at = now() where product_id = ${productId} returning stock`;
    await tx`insert into stock_movements (product_id, delta, reason, order_id, actor_id, note, stock_after)
      values (${productId}, ${units}, 'cancel', ${orderId}, ${actorId}, ${reason}, ${after.stock as number})`;
  }
  const red = await tx`delete from discount_redemptions where order_id = ${orderId} returning code_id`;
  for (const r of red) await tx`update discount_codes set used_count = greatest(used_count - 1, 0) where id = ${r.code_id as string}`;
  // Кодът „за следваща поръчка“ от тази поръчка се деактивира
  await tx`update discount_codes set active = false where source_order_id = ${orderId}`;
}
