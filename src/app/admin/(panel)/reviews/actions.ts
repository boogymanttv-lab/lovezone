"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, bool, int, str } from "@/lib/admin/flash";

const P = "/admin/reviews";

export async function addReview(f: FormData) {
  const u = await requireAdmin("reviews.manage");
  const db = sql();
  const rating = int(f, "rating");
  if (!(rating >= 1 && rating <= 5)) back(P, { err: "Оценка 1–5" });
  if (!bool(f, "permission")) back(P, { err: "Без писмено разрешение от клиента отзивът не може да бъде публикуван" });
  let orderId: string | null = null;
  if (str(f, "order")) {
    const [o] = await db`select id from orders where number = ${str(f, "order").toUpperCase()}`;
    if (!o) back(P, { err: "Няма поръчка с този номер" });
    orderId = o.id as string;
  }
  const data = {
    author: str(f, "author"),
    city: str(f, "city") || null,
    rating,
    title: str(f, "title"),
    body: str(f, "body"),
    review_date: str(f, "date") || new Date().toISOString().slice(0, 10),
    source: str(f, "source") || "email",
    verified_purchase: Boolean(orderId),
    order_id: orderId,
    permission: true,
    status: "pending",
  };
  if (!data.author || !data.title || !data.body) back(P, { err: "Попълнете автор, заглавие и текст" });
  const [r] = await db`insert into reviews ${db(data as never)} returning id`;
  await auditLog(u, "review.create", "review", r.id as string, null, data);
  back(P, { ok: "Отзивът е добавен като „чакащ“. Одобрете го, за да се покаже." });
}

export async function setReviewStatus(f: FormData) {
  const u = await requireAdmin("reviews.manage");
  const id = str(f, "id");
  const status = str(f, "status");
  if (!["approved", "hidden", "pending"].includes(status)) back(P, { err: "Невалиден статус" });
  const [before] = await sql()`select status from reviews where id = ${id}`;
  await sql()`update reviews set status = ${status} where id = ${id}`;
  await auditLog(u, "review.moderate", "review", id, before, { status });
  revalidatePath("/", "layout");
  back(P, { ok: "Статусът е променен" });
}
