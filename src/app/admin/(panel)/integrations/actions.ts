"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, str } from "@/lib/admin/flash";
import { syncOffices } from "@/lib/shipping";
import { pollDeliveries } from "@/lib/shipping/poll";
import { createWaybill, OpError } from "@/lib/orders/ops";
import { emailCustomer } from "@/lib/orders/notify";
import { loadOrder } from "@/lib/orders/repo";

const P = "/admin/integrations";

export async function syncAction(f: FormData) {
  const u = await requireAdmin("integrations.manage");
  const carrier = str(f, "carrier") === "speedy" ? "speedy" : "econt";
  try {
    const n = await syncOffices(carrier);
    await auditLog(u, "shipping.sync_offices", "courier_offices", carrier, null, { count: n });
    back(P, { ok: `Синхронизирани ${n} офиса/автомата` });
  } catch (e) {
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    await sql()`insert into integration_errors (integration, operation, message) values (${carrier}, 'syncOffices', ${(e as Error).message})`;
    back(P, { err: (e as Error).message });
  }
}

export async function pollAction() {
  await requireAdmin("integrations.manage");
  const r = await pollDeliveries();
  back(P, { ok: `Проверени ${r.checked} пратки, доставени: ${r.delivered}` });
}

export async function retryAction(f: FormData) {
  const u = await requireAdmin("integrations.manage");
  const id = Number(str(f, "id"));
  const [e] = await sql()`select * from integration_errors where id = ${id}`;
  if (!e) back(P, { err: "Няма такъв запис" });
  try {
    if (e.operation === "createWaybill" && e.order_id) await createWaybill(e.order_id as string, u);
    else if (e.integration === "resend" && e.order_id) {
      const o = await loadOrder(sql(), { id: e.order_id as string });
      if (o) await emailCustomer(o, e.operation === "shipped" ? "shipped" : "order_received");
    } else back(P, { err: "За тази операция няма автоматичен повторен опит" });
  } catch (err) {
    if (err instanceof OpError) back(P, { err: err.message });
    throw err;
  }
  await sql()`update integration_errors set resolved = true where id = ${id}`;
  revalidatePath(P);
  back(P, { ok: "Повторният опит е успешен" });
}

export async function resolveAction(f: FormData) {
  const u = await requireAdmin("integrations.manage");
  const id = Number(str(f, "id"));
  await sql()`update integration_errors set resolved = true where id = ${id}`;
  await auditLog(u, "integration.resolve", "integration_error", String(id), null, null);
  revalidatePath(P);
  back(P, { ok: "Отбелязано като решено" });
}
