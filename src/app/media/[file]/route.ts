import { readImage } from "@/lib/media/store";

export const runtime = "nodejs";

// Качените снимки. Адресът съдържа случаен код и никога не се променя — браузърът и CDN ги пазят задълго.
export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const m = /^([A-Za-z0-9_-]{8,40})\.(webp|jpg|png|avif|svg)$/.exec(file);
  if (!m) return new Response("Not found", { status: 404 });
  let img;
  try {
    img = await readImage(m[1]);
  } catch {
    return new Response("Unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  if (!img) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  const svg = img.contentType === "image/svg+xml";
  return new Response(new Uint8Array(img.data), {
    headers: {
      // SVG: никакъв код, дори ако файлът се отвори директно в браузъра
      ...(svg ? { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox" } : {}),
      "Content-Type": img.contentType,
      "Content-Length": String(img.data.length),
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
