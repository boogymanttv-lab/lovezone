import { submitReview } from "@/lib/marketing/automation";
import { guard, json, serverError } from "@/lib/security/api";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const blocked = await guard(req, "review", 6, 600);
  if (blocked) return blocked;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (b.website) return json({ ok: true });
  try {
    const r = await submitReview({
      token: String(b.token ?? ""),
      rating: Number(b.rating),
      title: String(b.title ?? ""),
      body: String(b.body ?? ""),
      author: String(b.author ?? ""),
      city: String(b.city ?? ""),
      permission: b.permission === true,
    });
    return r.ok ? json({ ok: true }) : json({ error: r.error }, 400);
  } catch (e) {
    return serverError(e, "review");
  }
}
