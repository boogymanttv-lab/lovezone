import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { hasDb, isBuild, sql } from "@/lib/db/client";
import { appSecret } from "@/lib/security/secret";

// Същият SQL като supabase/migrations/0009_integration_keys.sql (проверява се с тест)
export const KEYS_DDL = `-- Ключове на интеграции, въведени от админ панела (стойностите са криптирани с AES-256-GCM)
create table if not exists integration_keys (
  name        text primary key,
  value_enc   text not null,
  updated_by  uuid,
  updated_at  timestamptz not null default now()
);

do $$
begin
  alter table integration_keys enable row level security;
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on table public.integration_keys from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on table public.integration_keys from authenticated; end if;
end $$;
`;

export type KeyDef = {
  name: string;
  label: string;
  secret: boolean; // true = стойността никога не се показва (само последните 4 знака)
  hint?: string;
  placeholder?: string;
  pattern?: RegExp;
  patternMsg?: string;
};
export type KeyGroup = { id: string; title: string; help: string; keys: KeyDef[] };

// Само по-малко чувствителните ключове се въвеждат от панела. Базата, APP_SECRET, Stripe и CRON_SECRET остават във Vercel.
export const KEY_GROUPS: KeyGroup[] = [
  {
    id: "email", title: "Имейл (Resend)", help: "Нужен е за всички писма. Първо добавете и потвърдете домейна в Resend.",
    keys: [
      { name: "RESEND_API_KEY", label: "Resend API ключ", secret: true, placeholder: "re_...", pattern: /^re_[A-Za-z0-9_]{10,}$/, patternMsg: "Ключът започва с re_" },
      { name: "EMAIL_FROM", label: "От кого (подател)", secret: false, placeholder: "LoveZone <hello@lovezonebg.com>", pattern: /^[^<>@]*<?[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+>?$/, patternMsg: "Напр. LoveZone <hello@вашият-домейн.com>" },
      { name: "ADMIN_NOTIFICATION_EMAIL", label: "Имейл за известия към вас", secret: false, hint: "Тук идват писмата за нови поръчки.", pattern: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, patternMsg: "Невалиден имейл" },
    ],
  },
  {
    id: "econt", title: "Еконт", help: "Потребителско име и парола от вашия акаунт в Еконт (за товарителници).",
    keys: [
      { name: "ECONT_USERNAME", label: "Потребителско име", secret: false },
      { name: "ECONT_PASSWORD", label: "Парола", secret: true },
    ],
  },
  {
    id: "speedy", title: "Спиди", help: "Данните от договора ви със Спиди.",
    keys: [
      { name: "SPEEDY_USERNAME", label: "Потребителско име", secret: false },
      { name: "SPEEDY_PASSWORD", label: "Парола", secret: true },
      { name: "SPEEDY_SERVICE_ID", label: "Номер на услугата", secret: false, hint: "По подразбиране 505.", pattern: /^\d{1,6}$/, patternMsg: "Само цифри" },
    ],
  },
  {
    id: "google", title: "Google (статистика и реклама)", help: "Работят само след съгласие на посетителя в банера за бисквитки.",
    keys: [
      { name: "NEXT_PUBLIC_GA4_ID", label: "Google Analytics 4 — Measurement ID", secret: false, placeholder: "G-XXXXXXXXXX", pattern: /^G-[A-Z0-9]{6,14}$/, patternMsg: "Формат G-XXXXXXXXXX" },
      { name: "GA4_API_SECRET", label: "GA4 — API secret (резервно отчитане)", secret: true },
      { name: "NEXT_PUBLIC_GOOGLE_ADS_ID", label: "Google Ads — ID", secret: false, placeholder: "AW-123456789", pattern: /^AW-\d{6,12}$/, patternMsg: "Формат AW-123456789" },
      { name: "NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL", label: "Google Ads — етикет за покупка", secret: false, pattern: /^[A-Za-z0-9_-]{6,40}$/, patternMsg: "Невалиден етикет" },
    ],
  },
  {
    id: "meta", title: "Meta (Facebook / Instagram)", help: "Pixel и сървърни събития за рекламите.",
    keys: [
      { name: "NEXT_PUBLIC_META_PIXEL_ID", label: "Pixel ID", secret: false, pattern: /^\d{6,20}$/, patternMsg: "Само цифри" },
      { name: "META_CAPI_ACCESS_TOKEN", label: "Conversions API токен", secret: true },
      { name: "META_CAPI_TEST_EVENT_CODE", label: "Код за тестови събития (по желание)", secret: false },
    ],
  },
  {
    id: "verify", title: "Потвърждение на сайта", help: "Само стойността от мета-етикета, не целият етикет. Ако сайтът е потвърден по друг начин (DNS, импорт от Google), въведете verified-other — реда става зелен, без да се излъчва етикет.",
    keys: [
      { name: "GOOGLE_SITE_VERIFICATION", label: "Google Search Console", secret: false, pattern: /^[A-Za-z0-9_-]{10,100}$/, patternMsg: "Невалиден код" },
      { name: "BING_SITE_VERIFICATION", label: "Bing Webmaster", secret: false, pattern: /^[A-Za-z0-9_-]{10,100}$/, patternMsg: "Невалиден код" },
      { name: "META_DOMAIN_VERIFICATION", label: "Meta Business (домейн)", secret: false, pattern: /^[A-Za-z0-9_-]{10,100}$/, patternMsg: "Невалиден код" },
    ],
  },
];

// Остават САМО във Vercel (само статус в панела)
export const VERCEL_ONLY: { name: string; label: string }[] = [
  { name: "DATABASE_URL", label: "Връзка към базата данни" },
  { name: "APP_SECRET", label: "Главен таен ключ (подписи и криптиране)" },
  { name: "STRIPE_SECRET_KEY", label: "Stripe — таен ключ" },
  { name: "STRIPE_WEBHOOK_SECRET", label: "Stripe — ключ за уебхук" },
  { name: "CRON_SECRET", label: "Ключ за автоматичните задачи" },
];

export const ALL_KEYS = KEY_GROUPS.flatMap((g) => g.keys);
const BY_NAME = new Map(ALL_KEYS.map((k) => [k.name, k]));

// ───── криптиране ─────
const encKey = () => createHash("sha256").update(`lz-integration-keys:${appSecret()}`).digest();
export function encrypt(plain: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", encKey(), iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), ct].map((b) => b.toString("base64")).join(".");
}
export function decrypt(blob: string): string | null {
  try {
    const [iv, tag, ct] = blob.split(".").map((p) => Buffer.from(p, "base64"));
    const d = createDecipheriv("aes-256-gcm", encKey(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(ct), d.final()]).toString("utf8");
  } catch {
    return null; // сменен APP_SECRET или повреден запис
  }
}

// ───── зареждане в process.env (стойност от панела > стойност от Vercel) ─────
const g = globalThis as unknown as { __lzKeysAt?: number; __lzKeysBase?: Record<string, string | undefined>; __lzKeysVals?: Map<string, string> };
const TTL_MS = 60_000;

let ddlReady: Promise<void> | null = null;
const ensureTable = () => (ddlReady ??= sql().unsafe(KEYS_DDL).then(() => undefined).catch((e) => { ddlReady = null; throw e; }));

export async function ensureKeys(force = false) {
  if (!hasDb() || isBuild()) return;
  if (!force && g.__lzKeysAt && Date.now() - g.__lzKeysAt < TTL_MS) return;
  g.__lzKeysAt = Date.now(); // и при грешка не питаме базата при всяка заявка
  try {
    g.__lzKeysBase ??= Object.fromEntries(ALL_KEYS.map((k) => [k.name, process.env[k.name]]));
    await ensureTable();
    const rows = await sql()`select name, value_enc from integration_keys`;
    const vals = new Map<string, string>();
    for (const r of rows) {
      const v = BY_NAME.has(r.name as string) ? decrypt(r.value_enc as string) : null;
      if (v) vals.set(r.name as string, v);
    }
    g.__lzKeysVals = vals;
    for (const k of ALL_KEYS) {
      const v = vals.get(k.name) ?? g.__lzKeysBase[k.name];
      if (v === undefined || v === "") delete process.env[k.name];
      else process.env[k.name] = v;
    }
  } catch (e) {
    console.error("[integration-keys]", (e as Error).message);
  }
}

export type KeyStatus = { set: boolean; source: "panel" | "vercel" | "none"; preview: string };

// За админ екрана: никога не връща пълна тайна
export async function keyStatuses(): Promise<Record<string, KeyStatus>> {
  await ensureKeys(true);
  const out: Record<string, KeyStatus> = {};
  for (const k of ALL_KEYS) {
    const panel = g.__lzKeysVals?.get(k.name);
    const val = panel ?? g.__lzKeysBase?.[k.name] ?? "";
    out[k.name] = {
      set: Boolean(val),
      source: panel ? "panel" : val ? "vercel" : "none",
      preview: !val ? "" : k.secret ? `•••• ${val.slice(-4)}` : val,
    };
  }
  return out;
}

export async function saveKey(name: string, value: string, userId: string | null): Promise<{ ok: true } | { ok: false; error: string }> {
  const def = BY_NAME.get(name);
  if (!def) return { ok: false, error: "Непознат ключ" };
  const v = value.trim();
  if (!v || v.length > 600) return { ok: false, error: "Празна или твърде дълга стойност" };
  if (def.pattern && !def.pattern.test(v)) return { ok: false, error: `${def.label}: ${def.patternMsg ?? "невалиден формат"}` };
  await ensureTable();
  await sql()`insert into integration_keys (name, value_enc, updated_by) values (${name}, ${encrypt(v)}, ${userId})
    on conflict (name) do update set value_enc = excluded.value_enc, updated_by = excluded.updated_by, updated_at = now()`;
  await ensureKeys(true);
  return { ok: true };
}

export async function deleteKey(name: string) {
  if (!BY_NAME.has(name)) return;
  await ensureTable();
  await sql()`delete from integration_keys where name = ${name}`;
  await ensureKeys(true);
}
