import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { renderMarkdown } from "@/lib/blog/markdown";
import { isValidSlug, readingMinutes, slugify } from "@/lib/blog/slug";

const html = (md: string) => renderToStaticMarkup(<>{renderMarkdown(md)}</>);

describe("блог: slug", () => {
  it.each([
    ["Идеи за вечер у дома", "idei-za-vecher-u-doma"],
    ["10 идеи за двама!", "10-idei-za-dvama"],
    ["  Щастие & любов  ", "shtastie-lyubov"],
    ["Hello   World", "hello-world"],
  ])("%s → %s", (i, o) => expect(slugify(i)).toBe(o));
  it("валидира адреси", () => {
    expect(isValidSlug("idei-za-dvama")).toBe(true);
    expect(isValidSlug("Идеи")).toBe(false);
    expect(isValidSlug("a--b")).toBe(false);
  });
  it("време за четене", () => {
    expect(readingMinutes("дума ".repeat(450))).toBe(3);
    expect(readingMinutes("")).toBe(1);
  });
});

describe("блог: markdown е безопасен", () => {
  it("рендира заглавия, списъци и форматиране", () => {
    const out = html("## Заглавие\n\nТекст с **удебелено** и *курсив*.\n\n- едно\n- две\n\n1. а\n2. б");
    expect(out).toContain("<h2");
    expect(out).toContain("<strong>удебелено</strong>");
    expect(out).toContain("<em>курсив</em>");
    expect(out).toContain("<ul");
    expect(out).toContain("<ol");
  });
  it("не пропуска суров HTML и скриптове", () => {
    const out = html('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>');
    expect(out).not.toContain("<script");
    expect(out).not.toContain("<img");
    expect(out).toContain("&lt;script&gt;");
  });
  it("блокира опасни връзки и изображения", () => {
    expect(html("[клик](javascript:alert(1))")).not.toContain("href");
    expect(html("[клик](data:text/html,x)")).not.toContain("href");
    expect(html("![x](javascript:alert(1))")).not.toContain("<img");
    expect(html("![x](//evil.com/a.png)")).not.toContain("<img");
  });
  it("външните връзки са с noopener", () => {
    const out = html("[сайт](https://example.com)");
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain('target="_blank"');
  });
  it("вътрешните връзки са без target", () => {
    const out = html("[продукт](/produkt)");
    expect(out).toContain('href="/produkt"');
    expect(out).not.toContain("target");
  });
});
