import { describe, it, expect } from "vitest";
import { blogSeed } from "../../src/data/blog-seed";
import { isValidSlug } from "../../src/lib/blog/slug";

describe("blog seed", () => {
  it("има 20 уникални статии с валидни полета", () => {
    expect(blogSeed.length).toBe(20);
    const slugs = new Set(blogSeed.map((b) => b.slug));
    expect(slugs.size).toBe(20);
    for (const b of blogSeed) {
      expect(isValidSlug(b.slug), b.slug).toBe(true);
      expect(b.seoTitle.length, b.slug + " seoTitle").toBeLessThanOrEqual(70);
      expect(b.seoDescription.length, b.slug + " seoDesc").toBeLessThanOrEqual(170);
      expect(b.seoDescription.length, b.slug + " seoDesc min").toBeGreaterThan(80);
      expect(b.excerpt.length, b.slug + " excerpt").toBeLessThanOrEqual(200);
      expect(b.body.length, b.slug + " body").toBeGreaterThanOrEqual(300);
      expect(b.coverAlt.length).toBeGreaterThan(5);
    }
  });
  it("вътрешните /blog/ връзки сочат към съществуващи статии", () => {
    const slugs = new Set(blogSeed.map((b) => b.slug));
    for (const b of blogSeed)
      for (const m of b.body.matchAll(/\]\(\/blog\/([a-z0-9-]+)\)/g))
        expect(slugs.has(m[1]), `${b.slug} -> ${m[1]}`).toBe(true);
  });
});
