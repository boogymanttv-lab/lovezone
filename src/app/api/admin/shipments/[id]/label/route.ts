import { sql } from "@/lib/db/client";
import { adminFromRequest } from "@/lib/auth/session";
import { couriers } from "@/lib/shipping";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await adminFromRequest("shipments.manage"))) return new Response("Forbidden", { status: 403 });
  const { id } = await params;
  const [s] = await sql()`select carrier, waybill, label_url from shipments where id = ${id}`;
  if (!s?.waybill) return new Response("Няма товарителница", { status: 404 });
  if (s.label_url) return Response.redirect(s.label_url as string, 302);
  const a = couriers[s.carrier as "econt" | "speedy"];
  if (!a.label || !a.configured()) return new Response("Етикетът не е наличен през API — отпечатайте от системата на куриера", { status: 404 });
  try {
    const l = await a.label(s.waybill as string);
    return new Response(l.body, { headers: { "Content-Type": l.contentType, "Content-Disposition": `inline; filename="${s.waybill}.pdf"` } });
  } catch (e) {
    return new Response(`Грешка: ${(e as Error).message}`, { status: 502 });
  }
}
