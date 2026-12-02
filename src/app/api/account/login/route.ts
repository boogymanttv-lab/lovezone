import { requestLogin } from "@/lib/account";
import { guard, json, serverError } from "@/lib/security/api";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const blocked = await guard(req, "account-login", 6, 600);
  if (blocked) return blocked;
  const b = (await req.json().catch(() => ({}))) as { email?: string; website?: string };
  if (b.website) return json({ ok: true });
  try {
    const r = await requestLogin(String(b.email ?? ""));
    return r.ok ? json({ ok: true }) : json({ error: r.error }, 400);
  } catch (e) {
    return serverError(e, "account-login");
  }
}
