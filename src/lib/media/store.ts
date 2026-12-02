import "server-only";
import { lookup } from "dns/promises";
import { isIP } from "net";
import { randomBytes } from "crypto";
import { sql } from "@/lib/db/client";

export const MAX_INPUT_BYTES = 12 * 1024 * 1024;
const MAX_SIDE = 2400;

export class MediaError extends Error {}

let tableReady = false;
// Таблицата се създава при първо ползване, ако миграцията още не е пускана
export async function ensureMediaTable() {
  if (tableReady) return;
  const db = sql();
  await db`create table if not exists media (
    id text primary key, content_type text not null, size integer not null, width integer, height integer,
    data bytea not null, source_url text, created_by text, created_at timestamptz not null default now())`;
  // Същата защита като в миграциите: без достъп за публичните роли на Supabase
  await db`alter table media enable row level security`;
  await db.unsafe(`do $$ begin
    if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on table public.media from anon'; end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then execute 'revoke all on table public.media from authenticated'; end if;
  end $$`);
  tableReady = true;
}

// Разпознава формата по първите байтове (не вярваме на разширението или на заявения тип)
const SVG_START = /^\s*(?:<\?xml[^>]*\?>\s*)?(?:<!--[\s\S]*?-->\s*)*(?:<!DOCTYPE[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/i;

export function sniffImage(b: Uint8Array): "jpeg" | "png" | "webp" | "avif" | "gif" | "svg" | null {
  const hex = Buffer.from(b.slice(0, 16)).toString("hex");
  if (hex.startsWith("ffd8ff")) return "jpeg";
  if (hex.startsWith("89504e47")) return "png";
  if (hex.startsWith("52494646") && hex.slice(16, 24) === "57454250") return "webp";
  if (hex.slice(8, 16) === "66747970" && /^(61766966|61766973)/.test(hex.slice(16, 24))) return "avif";
  if (hex.startsWith("47494638")) return "gif";
  const head = Buffer.from(b.slice(0, 4096)).toString("utf8").replace(/^\uFEFF/, "");
  if (SVG_START.test(head)) return "svg";
  return null;
}

export const MAX_SVG_BYTES = 1024 * 1024;

// SVG е код, не пиксели — затова го пускаме само „чист“: без скриптове, външни препратки и вградени страници.
// При съмнение файлът се отказва (не се „поправя“ мълчаливо). Качените SVG се показват само през <img> и се
// сервират с ограничаваща политика, така че дори да е пропуснато нещо, не може да се изпълни код.
export function sanitizeSvg(input: Buffer): string {
  if (input.length > MAX_SVG_BYTES) throw new MediaError("SVG файлът е твърде голям (макс. 1 MB)");
  let t = input.toString("utf8").replace(/^\uFEFF/, "");
  if (/<!ENTITY/i.test(t)) throw new MediaError("SVG файлът съдържа недопустими елементи (ENTITY)");
  t = t.replace(/<\?xml[\s\S]*?\?>/gi, "").replace(/<!DOCTYPE[^>[]*(?:\[[\s\S]*?\])?\s*>/gi, "").replace(/<!--[\s\S]*?-->/g, "").trim();
  const bad: [RegExp, string][] = [
    [/<\s*script/i, "скриптове"],
    [/<\s*foreignObject/i, "вградено съдържание (foreignObject)"],
    [/<\s*(iframe|embed|object|audio|video|link|meta|base|form|input)\b/i, "вградени елементи"],
    [/<\s*(?:animate|set)\b[^>]*attributeName\s*=\s*["']?\s*(?:href|xlink:href)/i, "анимация на препратки"],
    [/\son[a-z]+\s*=/i, "обработчици на събития (onclick…)"],
    [/(?:java|vb)script\s*:/i, "javascript: адреси"],
    [/\b(?:xlink:)?href\s*=\s*["']?\s*(?:https?:|\/\/|file:|ftp:)/i, "външни препратки"],
    [/data\s*:\s*text\/html/i, "вграден HTML"],
    [/@import|url\(\s*["']?\s*(?:https?:|\/\/)/i, "външни ресурси в стилове"],
  ];
  for (const [re, what] of bad) if (re.test(t)) throw new MediaError(`SVG файлът съдържа недопустимо съдържание: ${what}. Експортирайте го наново (по възможност „Outline text“ и без вградени скриптове)`);
  const m = /<svg\b[^>]*>/i.exec(t);
  if (!m) throw new MediaError("Това не е валиден SVG файл");
  let root = m[0];
  if (!/\sxmlns\s*=/.test(root)) root = root.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  // Без viewBox браузърът не знае пропорциите — вземаме ги от width/height, ако ги има
  if (!/\sviewBox\s*=/i.test(root)) {
    const w = /\swidth\s*=\s*["']?\s*([\d.]+)\s*(?:px)?\s*["']/i.exec(root)?.[1];
    const h = /\sheight\s*=\s*["']?\s*([\d.]+)\s*(?:px)?\s*["']/i.exec(root)?.[1];
    if (w && h) root = root.replace(/<svg\b/i, `<svg viewBox="0 0 ${w} ${h}"`);
  }
  return t.replace(m[0], root);
}

// Оразмерява до 2400 px и превръща в WebP (малък файл, запазва прозрачност). Ако sharp липсва — запазва оригинала.
export async function processImage(input: Buffer): Promise<{ data: Buffer; contentType: string; ext: string; width: number | null; height: number | null }> {
  const kind = sniffImage(input);
  if (!kind) throw new MediaError("Това не е снимка (поддържани: JPG, PNG, WebP, AVIF, GIF, SVG)");
  if (kind === "svg") {
    const data = Buffer.from(sanitizeSvg(input), "utf8");
    return { data, contentType: "image/svg+xml", ext: "svg", width: null, height: null };
  }
  let sharp: (typeof import("sharp"))["default"] | null = null;
  try {
    sharp = (await import("sharp")).default;
  } catch {
    sharp = null;
  }
  if (!sharp) {
    if (kind === "gif" || input.length > 6 * 1024 * 1024) throw new MediaError("Снимката е твърде голяма или във формат, който не може да се обработи");
    const mime = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif" } as const;
    return { data: input, contentType: mime[kind], ext: kind === "jpeg" ? "jpg" : kind, width: null, height: null };
  }
  try {
    const out = await sharp(input, { limitInputPixels: 60_000_000 })
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer({ resolveWithObject: true });
    return { data: out.data, contentType: "image/webp", ext: "webp", width: out.info.width, height: out.info.height };
  } catch {
    throw new MediaError("Снимката не може да бъде прочетена (повреден файл?)");
  }
}

export async function saveImage(input: Buffer, by: string | null, sourceUrl: string | null = null) {
  await ensureMediaTable();
  const img = await processImage(input);
  const id = randomBytes(12).toString("base64url");
  await sql()`insert into media (id, content_type, size, width, height, data, source_url, created_by)
    values (${id}, ${img.contentType}, ${img.data.length}, ${img.width}, ${img.height}, ${img.data}, ${sourceUrl}, ${by})`;
  return { url: `/media/${id}.${img.ext}`, id, width: img.width, height: img.height, bytes: img.data.length };
}

export async function readImage(id: string) {
  await ensureMediaTable();
  const [r] = await sql()`select content_type, data from media where id = ${id}`;
  return r ? { contentType: r.content_type as string, data: r.data as Buffer } : null;
}

// ───────── Внос от линк (със защита срещу достъп до вътрешни адреси) ─────────
export function isPrivateIp(ip: string): boolean {
  if (ip.startsWith("::ffff:")) return isPrivateIp(ip.slice(7));
  if (isIP(ip) === 6) {
    const l = ip.toLowerCase();
    return l === "::1" || l === "::" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe80") || l.startsWith("fe9") || l.startsWith("fea") || l.startsWith("feb");
  }
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = p;
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

async function assertPublicHost(u: URL) {
  if (!/^https?:$/.test(u.protocol)) throw new MediaError("Адресът трябва да започва с http:// или https://");
  if (u.username || u.password) throw new MediaError("Адресът не може да съдържа потребител и парола");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (!addrs.length) throw new MediaError("Адресът не може да бъде намерен");
  if (addrs.some((a) => isPrivateIp(a.address))) throw new MediaError("Този адрес не е позволен");
}

export async function fetchRemoteImage(link: string): Promise<Buffer> {
  let u: URL;
  try {
    u = new URL(link.trim());
  } catch {
    throw new MediaError("Невалиден адрес");
  }
  for (let hop = 0; hop < 4; hop++) {
    await assertPublicHost(u);
    let res: Response;
    try {
      res = await fetch(u, {
        redirect: "manual",
        signal: AbortSignal.timeout(12_000),
        headers: { "user-agent": "Mozilla/5.0 (compatible; ImageImport/1.0)", accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8" },
      });
    } catch {
      throw new MediaError("Адресът не отговори. Проверете линка");
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      u = new URL(res.headers.get("location")!, u);
      continue;
    }
    if (!res.ok) throw new MediaError(`Адресът върна грешка (${res.status})`);
    const len = Number(res.headers.get("content-length") || 0);
    if (len > MAX_INPUT_BYTES) throw new MediaError("Снимката е твърде голяма (макс. 12 MB)");
    const reader = res.body?.getReader();
    if (!reader) throw new MediaError("Празен отговор");
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > MAX_INPUT_BYTES) {
        await reader.cancel();
        throw new MediaError("Снимката е твърде голяма (макс. 12 MB)");
      }
      chunks.push(value);
    }
    const buf = Buffer.concat(chunks);
    if (!sniffImage(buf)) {
      if (/html/i.test(res.headers.get("content-type") ?? ""))
        throw new MediaError("Това е уеб страница, а не снимка. Натиснете десен бутон върху снимката → „Копирай адреса на изображението“");
      throw new MediaError("Адресът не води до снимка");
    }
    return buf;
  }
  throw new MediaError("Твърде много пренасочвания");
}
