import { ensureKeys } from "@/lib/integrations/keys";
import "server-only";
import { sql } from "@/lib/db/client";
import { changeStatus } from "@/lib/orders/ops";
import { couriers } from ".";

const SYSTEM = { id: "00000000-0000-0000-0000-000000000000", email: "system" };

// Проверява при куриерите изпратените пратки и маркира доставените (polling — Еконт/Спиди нямат стандартни webhooks)
export async function pollDeliveries() {
  await ensureKeys();
  const db = sql();
  const rows = await db`select s.order_id, s.carrier, s.waybill from shipments s join orders o on o.id = s.order_id
    where o.order_status = 'shipped' and s.waybill is not null and s.status in ('created','in_transit') limit 200`;
  let delivered = 0;
  for (const carrier of ["econt", "speedy"] as const) {
    const a = couriers[carrier];
    const list = rows.filter((r) => r.carrier === carrier);
    if (!list.length || !a.configured() || !a.deliveredAmong) continue;
    try {
      const done = new Set(await a.deliveredAmong(list.map((r) => r.waybill as string)));
      for (const r of list)
        if (done.has(r.waybill as string)) {
          await changeStatus(r.order_id as string, "delivered", SYSTEM, "Отчетено от куриера");
          delivered++;
        }
    } catch (e) {
      await db`insert into integration_errors (integration, operation, message) values (${carrier}, 'poll', ${(e as Error).message})`;
    }
  }
  return { checked: rows.length, delivered };
}
