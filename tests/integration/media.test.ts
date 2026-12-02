import { beforeAll, describe, expect, it } from "vitest";
import sharp from "sharp";
import { TEST_URL, resetDb } from "./setup";

describe.skipIf(!TEST_URL)("качени снимки", () => {
  beforeAll(async () => {
    await resetDb();
  });

  it("голяма снимка се смалява до WebP, записва се и се сервира с дълъг кеш", async () => {
    const { saveImage } = await import("@/lib/media/store");
    const { GET } = await import("@/app/media/[file]/route");
    const big = await sharp({ create: { width: 4000, height: 3000, channels: 3, background: { r: 120, g: 30, b: 50 } } }).jpeg().toBuffer();
    const r = await saveImage(big, "test@lovezone.bg");
    expect(r.url).toMatch(/^\/media\/[\w-]+\.webp$/);
    expect(r.width).toBe(2400);
    expect(r.height).toBe(1800);
    expect(r.bytes).toBeLessThan(big.length);

    const res = await GET(new Request("http://x" + r.url), { params: Promise.resolve({ file: r.url.slice("/media/".length) }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(res.headers.get("cache-control")).toContain("immutable");
    const meta = await sharp(Buffer.from(await res.arrayBuffer())).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.width).toBe(2400);
  });

  it("малка снимка не се уголемява; не-снимка се отказва; липсваща е 404", async () => {
    const { saveImage } = await import("@/lib/media/store");
    const { GET } = await import("@/app/media/[file]/route");
    const small = await sharp({ create: { width: 300, height: 200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0.5 } } }).png().toBuffer();
    expect((await saveImage(small, null)).width).toBe(300);
    await expect(saveImage(Buffer.from("<html>не е снимка</html>"), null)).rejects.toThrow(/не е снимка/);
    const missing = await GET(new Request("http://x/media/abcdefghijkl.webp"), { params: Promise.resolve({ file: "abcdefghijkl.webp" }) });
    expect(missing.status).toBe(404);
    const bad = await GET(new Request("http://x/media/..%2Fetc.webp"), { params: Promise.resolve({ file: "../etc.webp" }) });
    expect(bad.status).toBe(404);
  });
});
