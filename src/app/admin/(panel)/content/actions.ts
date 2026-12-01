"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, str } from "@/lib/admin/flash";
import type { Content } from "@/lib/types";

const P = "/admin/content";
const lines = (v: string) => v.split("\n").map((l) => l.trim()).filter(Boolean);

function repeated(f: FormData, prefix: string, fields: string[]) {
  const out: Record<string, string>[] = [];
  for (let i = 0; i < 30; i++) {
    const row: Record<string, string> = {};
    for (const k of fields) row[k] = str(f, `${prefix}.${i}.${k}`);
    if (fields.some((k) => row[k])) out.push(row);
  }
  return out;
}

export async function saveBlock(f: FormData) {
  const u = await requireAdmin("content.manage");
  const key = str(f, "key") as keyof Content;
  let value: unknown;
  switch (key) {
    case "hero":
      value = { eyebrow: str(f, "eyebrow"), title: str(f, "title"), accent: str(f, "accent"), titleEnd: str(f, "titleEnd") };
      break;
    case "trust":
      value = lines(str(f, "items")).slice(0, 6);
      break;
    case "benefits":
      value = repeated(f, "b", ["eyebrow", "title", "text", "image", "alt"]).filter((b) => b.title && b.image);
      break;
    case "howItWorks":
      value = { title: str(f, "title"), accent: str(f, "accent"), intro: str(f, "intro"), steps: repeated(f, "s", ["title", "text"]).filter((s) => s.title) };
      break;
    case "specs":
      value = {
        title: str(f, "title"),
        image: str(f, "image"),
        alt: str(f, "alt"),
        rows: lines(str(f, "rows")).map((l) => l.split("|").map((x) => x.trim())).filter((r) => r[0] && r[1]).map(([k, v]) => [k, v]),
      };
      break;
    case "discreet":
      value = { title: str(f, "title"), accent: str(f, "accent"), points: lines(str(f, "points")), image: str(f, "image"), alt: str(f, "alt") };
      break;
    case "faq":
      value = repeated(f, "q", ["q", "a"]).filter((x) => x.q && x.a);
      break;
    case "finalCta":
      value = { eyebrow: str(f, "eyebrow"), title: str(f, "title"), accent: str(f, "accent"), note: str(f, "note") };
      break;
    default:
      back(P, { err: "Непознат блок" });
  }
  const db = sql();
  const [before] = await db`select value from content_blocks where key = ${key}`;
  await db`insert into content_blocks (key, value, updated_by) values (${key}, ${db.json(value as never)}, ${u.id})
    on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now()`;
  await auditLog(u, "content.update", "content", key, before?.value ?? null, value);
  revalidatePath("/", "layout");
  back(`${P}#${key}`, { ok: "Съдържанието е запазено и публикувано" });
}
