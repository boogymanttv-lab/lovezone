import "server-only";
import { unstable_cache } from "next/cache";

// Кеш на четенията от базата (общ за всички посетители): страниците не чакат базата при всяко отваряне.
// Промените от админа се виждат до TTL секунди. В тестове и dev кеш няма.
export function cached<A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string, seconds = 30): (...args: A) => Promise<R> {
  if (process.env.NODE_ENV !== "production") return fn;
  return unstable_cache(fn, [key], { revalidate: seconds });
}
