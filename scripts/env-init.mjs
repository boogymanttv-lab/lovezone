// Създава .env.local от .env.example с генерирани тайни ключове (APP_SECRET, ADMIN_SETUP_TOKEN, CRON_SECRET).
// Старият .env.local се запазва като .env.local.bak. Използване: npm run env:init
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "fs";
import { randomBytes } from "crypto";

const r = () => randomBytes(32).toString("base64url");
if (existsSync(".env.local")) {
  const cur = readFileSync(".env.local", "utf8");
  if (/^APP_SECRET=.{32,}$/m.test(cur)) {
    console.log(".env.local вече е във формата на v2 — нищо не е променено.");
    process.exit(0);
  }
  copyFileSync(".env.local", ".env.local.bak");
  console.log("Старият файл е запазен като .env.local.bak");
}
const s = readFileSync(".env.example", "utf8")
  .replace(/^APP_SECRET=$/m, `APP_SECRET=${r()}`)
  .replace(/^ADMIN_SETUP_TOKEN=$/m, `ADMIN_SETUP_TOKEN=${r()}`)
  .replace(/^CRON_SECRET=$/m, `CRON_SECRET=${r()}`);
writeFileSync(".env.local", s);
const token = s.match(/^ADMIN_SETUP_TOKEN=(.*)$/m)[1];
console.log("Готово: .env.local е създаден.");
console.log("Ключ за първоначална настройка на /admin (ADMIN_SETUP_TOKEN):");
console.log(token);
console.log("Остава да добавите DATABASE_URL от Supabase.");
