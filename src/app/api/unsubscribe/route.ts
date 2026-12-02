import { unsubscribe } from "@/lib/marketing/subscribers";
import { optOut } from "@/lib/marketing/automation";
import { json } from "@/lib/security/api";

export const runtime = "nodejs";

// Отписване с едно кликване от пощенския клиент (List-Unsubscribe-Post)
export async function POST(req: Request) {
  const p = new URL(req.url).searchParams;
  const e = p.get("e");
  if (e) return json({ ok: await optOut(e, p.get("s") ?? "") }); // напомняния и покани за отзив
  return json({ ok: await unsubscribe(p.get("t") ?? "") });
}
