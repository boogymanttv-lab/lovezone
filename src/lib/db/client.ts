import "server-only";
import postgres from "postgres";

// Връзка към Supabase Postgres САМО от сървъра.
// На Vercel използвайте Transaction pooler адреса (порт 6543) от Supabase → Connect.
type Sql = postgres.Sql<Record<string, never>>;
const g = globalThis as unknown as { __lzSql?: Sql | null };

export function hasDb() {
  return Boolean(process.env.DATABASE_URL);
}

export function sql(): Sql {
  if (!process.env.DATABASE_URL) throw new DbUnavailable();
  if (!g.__lzSql) {
    g.__lzSql = postgres(process.env.DATABASE_URL, {
      prepare: false, // нужно за pgbouncer/Supavisor transaction mode
      max: Number(process.env.DATABASE_POOL_MAX || 5),
      idle_timeout: 10,
      max_lifetime: 60 * 10,
      // При build връзката не бива да виси: недостъпна база = бърз отказ и черновите данни
      connect_timeout: process.env.NEXT_PHASE === "phase-production-build" ? 4 : 5,
      transform: { undefined: null },
      onnotice: () => {},
    }) as unknown as Sql;
  }
  return g.__lzSql!;
}

// Твърд лимит за заявки към базата: ако връзката увисне, сайтът показва резервните данни, а не чака минути
export const DB_TIMEOUT_MS = process.env.NEXT_PHASE === "phase-production-build" ? 6000 : 5000;
export function withTimeout<T>(p: PromiseLike<T>, ms = DB_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("Базата не отговори навреме")), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

export class DbUnavailable extends Error {
  constructor() {
    super("DATABASE_URL не е настроен");
  }
}

export type Tx = postgres.TransactionSql<Record<string, never>>;

export type Db = Sql | Tx;
