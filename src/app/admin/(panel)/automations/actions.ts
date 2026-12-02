"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, bool, int, str } from "@/lib/admin/flash";
import { loadSettings } from "@/lib/content/store";

const P = "/admin/automations";
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export async function saveAutomation(f: FormData) {
  const u = await requireAdmin("marketing.manage");
  const cur = (await loadSettings()).automation;
  const d1 = clamp(int(f, "d1") || cur.cartDelaysHours[0], 1, 24);
  const d2 = clamp(int(f, "d2") || cur.cartDelaysHours[1], d1 + 1, 96);
  const d3 = clamp(int(f, "d3") || cur.cartDelaysHours[2], d2 + 1, 240);
  const value = {
    cartEnabled: bool(f, "cartEnabled"),
    cartDelaysHours: [d1, d2, d3] as [number, number, number],
    cartDiscountPercent: clamp(int(f, "cartDiscountPercent") || 0, 0, 30),
    reviewEnabled: bool(f, "reviewEnabled"),
    reviewDelayDays: clamp(int(f, "reviewDelayDays") || cur.reviewDelayDays, 1, 60),
  };
  const db = sql();
  await db`insert into site_settings (key, value, updated_by) values ('automation', ${db.json(value as never)}, ${u.id})
    on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now()`;
  await auditLog(u, "settings.automation", "site_settings", "automation", cur, value);
  revalidatePath("/", "layout");
  back(P, { ok: "Автоматизациите са запазени" });
}

// Спира всички чакащи напомняния за един имейл
export async function stopCart(f: FormData) {
  const u = await requireAdmin("marketing.manage");
  const id = str(f, "id");
  const db = sql();
  await db`update abandoned_carts set status = 'stopped' where id = ${id}`;
  await db`update email_queue set status = 'cancelled' where cart_id = ${id} and status in ('pending','sending')`;
  await auditLog(u, "cart.stop", "abandoned_cart", id, null, null);
  revalidatePath(P);
  back(P, { ok: "Напомнянията са спрени" });
}
