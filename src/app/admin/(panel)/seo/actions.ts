"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, bool, str } from "@/lib/admin/flash";
import { SEO_PATHS } from "./paths";

export async function saveSeo(f: FormData) {
  const u = await requireAdmin("seo.manage");
  const path = str(f, "path");
  if (!SEO_PATHS.some((p) => p.path === path)) back("/admin/seo", { err: "Непозната страница" });
  const data = { path, title: str(f, "title") || null, description: str(f, "description") || null, og_image: str(f, "ogImage") || null, noindex: bool(f, "noindex") };
  const db = sql();
  await db`insert into page_seo ${db(data as never)} on conflict (path) do update set title = excluded.title, description = excluded.description, og_image = excluded.og_image, noindex = excluded.noindex, updated_at = now()`;
  await auditLog(u, "seo.update", "page_seo", path, null, data);
  revalidatePath(path === "/" ? "/" : path);
  back("/admin/seo", { ok: `SEO за ${path} е запазено` });
}
