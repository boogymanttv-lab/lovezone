import { searchOffices } from "@/lib/shipping";
import { json, serverError } from "@/lib/security/api";
import { rateLimit } from "@/lib/security/rate-limit";
import { clientIp } from "@/lib/security/request";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!(await rateLimit(`offices:${clientIp(req)}`, 60, 60))) return json({ error: "Твърде много заявки" }, 429);
  const u = new URL(req.url);
  const carrier = u.searchParams.get("carrier");
  if (carrier !== "econt" && carrier !== "speedy") return json({ error: "Невалиден куриер" }, 400);
  try {
    return json(await searchOffices(carrier, (u.searchParams.get("q") ?? "").slice(0, 60)));
  } catch (e) {
    return serverError(e, "offices");
  }
}
