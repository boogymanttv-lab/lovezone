import { unsubscribe } from "@/lib/marketing/subscribers";
import { json } from "@/lib/security/api";

export const runtime = "nodejs";

// Отписване с едно кликване от пощенския клиент (List-Unsubscribe-Post)
export async function POST(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  return json({ ok: await unsubscribe(t) });
}
