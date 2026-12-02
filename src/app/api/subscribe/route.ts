import { subscribe } from "@/lib/marketing/subscribers";
import { guard, json, serverError } from "@/lib/security/api";
import { clientIp } from "@/lib/security/request";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const blocked = await guard(req, "subscribe", 5, 600);
  if (blocked) return blocked;
  const b = (await req.json().catch(() => ({}))) as { email?: string; source?: string; consent?: boolean; website?: string };
  if (b.website) return json({ ok: true }); // скрито поле за ботове
  if (b.consent !== true) return json({ error: "Моля, отбележете съгласието." }, 400);
  try {
    const r = await subscribe(String(b.email ?? ""), String(b.source ?? "popup"), clientIp(req));
    return r.ok ? json({ ok: true }) : json({ error: r.error }, 400);
  } catch (e) {
    return serverError(e, "subscribe");
  }
}
