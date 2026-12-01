"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, bool, int, str } from "@/lib/admin/flash";
import { parseMoney } from "@/lib/money";

const P = "/admin/promotions";

export async function createCode(f: FormData) {
  const u = await requireAdmin("promotions.manage");
  const db = sql();
  const code = str(f, "code").toUpperCase();
  if (!/^[A-Z0-9-]{3,30}$/.test(code)) back(P, { err: "Кодът е 3–30 латински букви, цифри или тире" });
  const kind = str(f, "kind") === "fixed" ? "fixed" : "percent";
  const value = kind === "percent" ? int(f, "value") : parseMoney(str(f, "value"));
  if (!value || value <= 0 || (kind === "percent" && value > 100)) back(P, { err: "Невалидна стойност" });
  const minOrder = str(f, "minOrder") ? parseMoney(str(f, "minOrder")) : 0;
  const offers = f.getAll("offers").map(String).filter(Boolean);
  const data = {
    code,
    kind,
    value,
    starts_at: str(f, "startsAt") || null,
    ends_at: str(f, "endsAt") || null,
    usage_limit: str(f, "usageLimit") ? int(f, "usageLimit") : null,
    per_customer_limit: str(f, "perCustomer") ? int(f, "perCustomer") : null,
    min_order_minor: minOrder ?? 0,
    allowed_offer_codes: offers.length ? offers : null,
    active: true,
    note: str(f, "note") || null,
  };
  try {
    const [r] = await db`insert into discount_codes ${db(data as never)} returning id`;
    await auditLog(u, "discount.create", "discount", r.id as string, null, data);
  } catch (e) {
    if ((e as { code?: string }).code === "23505") back(P, { err: "Такъв код вече съществува" });
    throw e;
  }
  revalidatePath(P);
  back(P, { ok: `Кодът ${code} е създаден` });
}

export async function toggleCode(f: FormData) {
  const u = await requireAdmin("promotions.manage");
  const id = str(f, "id");
  const active = bool(f, "active");
  await sql()`update discount_codes set active = ${active} where id = ${id}`;
  await auditLog(u, active ? "discount.activate" : "discount.deactivate", "discount", id, null, { active });
  revalidatePath(P);
  back(P, { ok: active ? "Кодът е активиран" : "Кодът е деактивиран" });
}
