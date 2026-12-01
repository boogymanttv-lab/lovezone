// Прилага SQL миграциите от supabase/migrations по ред (само нови). Използване: npm run db:migrate
import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Липсва DATABASE_URL в .env.local");
  process.exit(1);
}
const db = postgres(url, { prepare: false, max: 1, onnotice: () => {} });
const dir = join(process.cwd(), "supabase", "migrations");

(async () => {
  await db`create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now())`;
  const done = new Set((await db`select version from schema_migrations`).map((r) => r.version as string));
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    console.log("→", f);
    await db.begin(async (tx) => {
      await tx.unsafe(readFileSync(join(dir, f), "utf8"));
      await tx`insert into schema_migrations (version) values (${f})`;
    });
  }
  console.log("Базата е актуална.");
  await db.end();
})().catch(async (e) => {
  console.error("Грешка:", e.message);
  await db.end();
  process.exit(1);
});
