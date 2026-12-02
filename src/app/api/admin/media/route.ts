import { NextResponse } from "next/server";
import { adminFromRequest, auditLog } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { MAX_INPUT_BYTES, MediaError, fetchRemoteImage, saveImage } from "@/lib/media/store";

export const runtime = "nodejs";
export const maxDuration = 60;

const err = (message: string, status = 400) => NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });

// Качване на снимка (файл) или внос от линк. Само за влезли администратори с право да редактират съдържание.
export async function POST(req: Request) {
  const u = await adminFromRequest();
  if (!u || !(can(u.role, "catalog.manage") || can(u.role, "content.manage") || can(u.role, "seo.manage"))) return err("Нямате достъп", 403);
  // Само от самия сайт (защита срещу заявки от други страници)
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return err("Недопустим източник", 403);

  try {
    const ct = req.headers.get("content-type") ?? "";
    let buf: Buffer;
    let source: string | null = null;
    if (ct.includes("application/json")) {
      const body = (await req.json().catch(() => null)) as { url?: string } | null;
      if (!body?.url || typeof body.url !== "string" || body.url.length > 2000) return err("Липсва адрес");
      source = body.url.trim();
      buf = await fetchRemoteImage(source);
    } else {
      const form = await req.formData().catch(() => null);
      const file = form?.get("file");
      if (!(file instanceof File) || !file.size) return err("Изберете файл");
      if (file.size > MAX_INPUT_BYTES) return err("Снимката е твърде голяма (макс. 12 MB)");
      buf = Buffer.from(await file.arrayBuffer());
    }
    const r = await saveImage(buf, u.email, source);
    await auditLog(u, "media.upload", "media", r.id, null, { url: r.url, source, bytes: r.bytes });
    return NextResponse.json(r, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof MediaError) return err(e.message);
    console.error("[media] грешка:", (e as Error).message);
    return err("Снимката не можа да се запази. Опитайте отново", 500);
  }
}
