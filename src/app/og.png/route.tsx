import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getStore } from "@/lib/content/store";
import { readImage } from "@/lib/media/store";

export const runtime = "nodejs";
export const revalidate = 3600;

// Снимка за споделяне (Viber, Facebook, Messenger…) в стила на сайта: малиново → черно, кутията вляво, заглавието вдясно.
// Взема първата снимка на продукта и текстовете от админа, затова се обновява сама при промяна.
const font = (f: string) => readFile(join(process.cwd(), "assets/og", f));

async function productImage(src: string | undefined): Promise<string | null> {
  if (!src) return null;
  try {
    let buf: Buffer | null = null;
    const m = /^\/media\/([A-Za-z0-9_-]{8,40})\.(webp|jpg|png|avif)$/.exec(src);
    if (m) buf = (await readImage(m[1]))?.data ?? null;
    else if (src.startsWith("/images/")) buf = await readFile(join(process.cwd(), "public", src));
    if (!buf) return null;
    const sharp = (await import("sharp")).default;
    const png = await sharp(buf).resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET() {
  const store = await getStore();
  const { hero } = store.content;
  const img = await productImage(store.product.images[0]?.src);
  const [c5, c7, l5, l7, ci, li] = await Promise.all([
    font("montserrat-cyr-500.ttf"), font("montserrat-cyr-700.ttf"), font("montserrat-lat-500.ttf"),
    font("montserrat-lat-700.ttf"), font("montserrat-cyri-700.ttf"), font("montserrat-lati-700.ttf"),
  ]);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", fontFamily: "Montserrat, MontserratCyr", color: "#fff", background: "linear-gradient(180deg, #b3295b 0%, #8a1f46 30%, #4a1026 62%, #000 100%)" }}>
        <div style={{ width: 560, height: "100%", display: "flex", alignItems: "center", justifyContent: "center", padding: 40 }}>
          <div style={{ width: 470, height: 470, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 48, background: "rgba(255,255,255,0.08)" }}>
            {img ? <img src={img} alt="" style={{ maxWidth: 430, maxHeight: 430, objectFit: "contain" }} /> : null}
          </div>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", paddingRight: 60 }}>
          <div style={{ display: "flex", flexDirection: "column", fontWeight: 700, fontSize: 44, lineHeight: 0.9 }}>
            <span style={{ color: "#e0458a" }}>LOVE</span>
            <span style={{ color: "#5bc4e4" }}>ZONE</span>
          </div>
          <div style={{ marginTop: 34, fontSize: 26, fontWeight: 500, color: "#5bc4e4" }}>{hero.eyebrow}</div>
          <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", fontSize: 58, fontWeight: 700, lineHeight: 1.08 }}>
            <span>{hero.title}&nbsp;</span>
            <span style={{ fontStyle: "italic", color: "#5bc4e4" }}>{hero.accent}&nbsp;</span>
            <span>{hero.titleEnd}</span>
          </div>
          <div style={{ marginTop: 36, display: "flex" }}>
            <div style={{ display: "flex", padding: "14px 34px", borderRadius: 999, background: "#b3295b", fontSize: 26, fontWeight: 700 }}>lovezonebg.com</div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Montserrat", data: l5, weight: 500, style: "normal" },
        { name: "MontserratCyr", data: c5, weight: 500, style: "normal" },
        { name: "Montserrat", data: l7, weight: 700, style: "normal" },
        { name: "MontserratCyr", data: c7, weight: 700, style: "normal" },
        { name: "Montserrat", data: li, weight: 700, style: "italic" },
        { name: "MontserratCyr", data: ci, weight: 700, style: "italic" },
      ],
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
    },
  );
}
