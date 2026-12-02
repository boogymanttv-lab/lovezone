import { captureCart } from "@/lib/marketing/automation";
import { guard, json, serverError } from "@/lib/security/api";

export const runtime = "nodejs";

// Извиква се от поръчката само ако клиентът е отбелязал отметката и е въвел имейл
export async function POST(req: Request) {
  const blocked = await guard(req, "cart-reminder", 12, 600);
  if (blocked) return blocked;
  const b = (await req.json().catch(() => ({}))) as { email?: string; lines?: { code: string; qty: number }[]; consent?: boolean };
  if (b.consent !== true) return json({ error: "Липсва съгласие" }, 400);
  try {
    const r = await captureCart(String(b.email ?? ""), b.lines ?? []);
    return r.ok ? json({ ok: true }) : json({ error: r.error }, 400);
  } catch (e) {
    return serverError(e, "cart-reminder");
  }
}
