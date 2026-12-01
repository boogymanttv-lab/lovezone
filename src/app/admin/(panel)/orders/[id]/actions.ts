"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { back, str } from "@/lib/admin/flash";
import { addNote, changeStatus, createWaybill, markCodCollected, OpError, refund, setManualWaybill } from "@/lib/orders/ops";
import { emailCustomer } from "@/lib/orders/notify";
import { loadOrder } from "@/lib/orders/repo";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/orders/status";
import { parseMoney } from "@/lib/money";
import { sql } from "@/lib/db/client";

const path = (id: string) => `/admin/orders/${id}`;

async function run(id: string, fn: () => Promise<unknown>, ok: string) {
  try {
    await fn();
  } catch (e) {
    if (e instanceof OpError) back(path(id), { err: e.message });
    throw e;
  }
  revalidatePath(path(id));
  back(path(id), { ok });
}

export async function statusAction(f: FormData) {
  const u = await requireAdmin("orders.manage");
  const id = str(f, "id");
  const to = str(f, "to") as OrderStatus;
  if (!(ORDER_STATUSES as readonly string[]).includes(to)) back(path(id), { err: "Невалиден статус" });
  await run(id, () => changeStatus(id, to, u, str(f, "reason") || undefined), "Статусът е променен");
}

export async function noteAction(f: FormData) {
  const u = await requireAdmin("orders.view");
  const id = str(f, "id");
  if (!str(f, "note")) back(path(id), { err: "Празна бележка" });
  await run(id, () => addNote(id, str(f, "note"), u), "Бележката е добавена");
}

export async function waybillAction(f: FormData) {
  const u = await requireAdmin("shipments.manage");
  const id = str(f, "id");
  await run(id, () => createWaybill(id, u), "Товарителницата е създадена");
}

export async function manualWaybillAction(f: FormData) {
  const u = await requireAdmin("shipments.manage");
  const id = str(f, "id");
  await run(id, () => setManualWaybill(id, str(f, "waybill"), u), "Товарителницата е записана");
}

export async function codCollectedAction(f: FormData) {
  const u = await requireAdmin("payments.view");
  const id = str(f, "id");
  await run(id, () => markCodCollected(id, u, str(f, "note") || undefined), "Наложеният платеж е отбелязан като получен");
}

export async function refundAction(f: FormData) {
  const u = await requireAdmin("payments.refund");
  const id = str(f, "id");
  const amount = parseMoney(str(f, "amount"));
  if (!amount) back(path(id), { err: "Невалидна сума" });
  const method = str(f, "method") === "api" ? "api" : "manual";
  if (!str(f, "reason")) back(path(id), { err: "Посочете причина" });
  await run(id, () => refund(id, amount!, method, str(f, "reason"), u), method === "api" ? "Възстановяването е изпратено към оператора" : "Ръчното възстановяване е записано");
}

export async function resendEmailAction(f: FormData) {
  await requireAdmin("orders.manage");
  const id = str(f, "id");
  const tpl = str(f, "template") as "order_received" | "shipped";
  const o = await loadOrder(sql(), { id });
  if (!o) back("/admin/orders", { err: "Няма такава поръчка" });
  await run(id, () => emailCustomer(o!, tpl === "shipped" ? "shipped" : "order_received"), "Имейлът е изпратен повторно");
}
