import "server-only";
import postgres from "postgres";

// Връзка към Supabase Postgres САМО от сървъра.
// На Vercel използвайте Transaction pooler адреса (порт 6543) от Supabase → Connect.
type Sql = postgres.Sql<Record<string, never>>;
const g = globalThis as unknown as { __lzSql?: Sql | null; __lzRaw?: Sql | null; __lzBuildDbDown?: boolean; __lzBuildFails?: number; __lzBuildLastFail?: number };

export const isBuild = () => process.env.NEXT_PHASE === "phase-production-build";

export function hasDb() {
  // При build: след първата неуспешна заявка не опитваме повече — билдът не чака
  return Boolean(process.env.DATABASE_URL) && !(isBuild() && g.__lzBuildDbDown);
}

// true = при този build базата спря да отговаря
export const buildDbDown = () => isBuild() && Boolean(g.__lzBuildDbDown);

// При build даваме на базата 3 шанса (всеки път с нови връзки), след това спираме да я питаме
export function markBuildDbDown() {
  if (!isBuild()) return;
  const now = Date.now();
  if (now - (g.__lzBuildLastFail ?? 0) < 2000) return; // едновременните откази на няколко страници са един опит
  g.__lzBuildLastFail = now;
  g.__lzBuildFails = (g.__lzBuildFails ?? 0) + 1;
  if (g.__lzBuildFails >= 3) g.__lzBuildDbDown = true;
  else resetPool(); // следващият опит е с нови връзки
}

// Кога грешка от базата се заменя с резервни данни: при build и в dev.
// На живия сайт грешката се хвърля нагоре — тогава Next продължава да показва последната готова версия на страницата.
export const failSoft = () => isBuild() || process.env.NODE_ENV !== "production";

export function sql(): Sql {
  if (!process.env.DATABASE_URL) throw new DbUnavailable();
  if (!g.__lzSql) {
    const raw = postgres(process.env.DATABASE_URL, {
      prepare: false, // нужно за pgbouncer/Supavisor transaction mode
      // По една заявка на връзка (без pipelining): Supavisor в режим „транзакция“ не отговаря, когато по една
      // връзка се пращат няколко заявки наведнъж. Останалите чакат на опашка в приложението.
      max_pipeline: 1,
      max: isBuild() ? 2 : Number(process.env.DATABASE_POOL_MAX || 5),
      idle_timeout: 10,
      max_lifetime: 60 * 10,
      // При build връзката не бива да виси: недостъпна база = бърз отказ и черновите данни
      connect_timeout: isBuild() ? 4 : 5,
      transform: { undefined: null },
      onnotice: () => {},
    }) as unknown as Sql;
    g.__lzRaw = raw;
    g.__lzSql = guard(raw);
  }
  return g.__lzSql!;
}

// Всяка заявка има твърд лимит. Ако връзката „замръзне“ (без отговор), заявката се прекъсва,
// а връзките се затварят и следващата заявка отваря нови — сайтът не виси безкрайно.
const QUERY_MS = isBuild() ? 6000 : 10000;
const TX_MS = 30000;

function resetPool() {
  const old = g.__lzRaw;
  g.__lzSql = null;
  g.__lzRaw = null;
  void old?.end({ timeout: 0 }).catch(() => {});
}

function limit<T>(q: T, ms: number): T {
  const p = q as unknown as { then?: PromiseLike<unknown>["then"] };
  if (!p || typeof p.then !== "function") return q; // помощни обекти (sql(обект)) не са заявки
  const orig = p.then.bind(p);
  p.then = ((res?: (v: unknown) => unknown, rej?: (e: unknown) => unknown) =>
    withTimeout({ then: orig } as PromiseLike<unknown>, ms)
      .catch((e) => {
        if (e instanceof DbTimeout) resetPool();
        throw e;
      })
      .then(res, rej)) as PromiseLike<unknown>["then"];
  return q;
}

function guard(raw: Sql): Sql {
  return new Proxy(raw, {
    apply: (t, self, args) => limit(Reflect.apply(t as unknown as (...a: unknown[]) => unknown, self, args), QUERY_MS),
    get: (t, k, r) => {
      const v = Reflect.get(t, k, r);
      if (k === "begin" && typeof v === "function") return (...a: unknown[]) => limit((v as (...x: unknown[]) => unknown).apply(t, a), TX_MS);
      return v;
    },
  }) as Sql;
}

export class DbTimeout extends Error {
  constructor() {
    super("Базата не отговори навреме");
  }
}

// При build: до 3 опита с нови връзки (единичен засечен отговор от pooler-а не бива да остави страница с резервни данни)
export async function retryAtBuild<T>(fn: () => Promise<T>): Promise<T> {
  if (!isBuild()) return fn();
  let last: unknown;
  for (let i = 0; i < 3; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      resetPool();
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  throw last;
}

// Твърд лимит за заявки към базата: ако връзката увисне, сайтът показва резервните данни, а не чака минути
export const DB_TIMEOUT_MS = process.env.NEXT_PHASE === "phase-production-build" ? 6000 : 5000;
export function withTimeout<T>(p: PromiseLike<T>, ms = DB_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new DbTimeout()), ms);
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
