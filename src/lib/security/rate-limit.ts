import "server-only";
import { hasDb, sql } from "@/lib/db/client";

const memory = new Map<string, { count: number; reset: number }>();

function memoryLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = memory.get(key);
  if (!b || b.reset < now) {
    memory.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  b.count++;
  return b.count <= limit;
}

// Споделен лимит в базата (работи между всички serverless инстанции); резервно — в паметта.
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  if (!hasDb()) return memoryLimit(key, limit, windowSec * 1000);
  try {
    const [r] = await sql()`
      insert into rate_limits (key, count, reset_at)
      values (${key}, 1, now() + make_interval(secs => ${windowSec}))
      on conflict (key) do update set
        count = case when rate_limits.reset_at < now() then 1 else rate_limits.count + 1 end,
        reset_at = case when rate_limits.reset_at < now() then now() + make_interval(secs => ${windowSec}) else rate_limits.reset_at end
      returning count`;
    if (Math.random() < 0.01) void sql()`delete from rate_limits where reset_at < now() - interval '1 day'`.catch(() => {});
    return (r.count as number) <= limit;
  } catch {
    return memoryLimit(key, limit, windowSec * 1000);
  }
}
