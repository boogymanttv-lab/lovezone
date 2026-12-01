import "server-only";
import { createClient } from "@supabase/supabase-js";
import { randomToken } from "@/lib/security/tokens";

export const uploadsConfigured = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

const ALLOWED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "video/mp4": "mp4", "video/webm": "webm" };
const MAX = { image: 6 * 1024 * 1024, video: 25 * 1024 * 1024 };

// Качва медия в Supabase Storage (публичен bucket „media“) и връща публичния адрес
export async function uploadMedia(file: File): Promise<string> {
  if (!uploadsConfigured()) throw new Error("Качването не е настроено (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)");
  const ext = ALLOWED[file.type];
  if (!ext) throw new Error("Позволени формати: JPG, PNG, WebP, AVIF, MP4, WebM");
  const isVideo = file.type.startsWith("video/");
  if (file.size > (isVideo ? MAX.video : MAX.image)) throw new Error(`Файлът е твърде голям (макс. ${isVideo ? 25 : 6} MB)`);
  // Проверка на „магическите байтове“, а не само на заявения тип
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const hex = Buffer.from(head).toString("hex");
  const ok =
    (ext === "jpg" && hex.startsWith("ffd8ff")) ||
    (ext === "png" && hex.startsWith("89504e47")) ||
    (ext === "webp" && hex.startsWith("52494646") && hex.slice(16, 24) === "57454250") ||
    ((ext === "avif" || ext === "mp4") && hex.slice(8, 16) === "66747970") ||
    (ext === "webm" && hex.startsWith("1a45dfa3"));
  if (!ok) throw new Error("Съдържанието на файла не отговаря на формата");
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const path = `${new Date().toISOString().slice(0, 7)}/${randomToken(9)}.${ext}`;
  const { error } = await sb.storage.from("media").upload(path, await file.arrayBuffer(), { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(`Supabase Storage: ${error.message}`);
  return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
}
