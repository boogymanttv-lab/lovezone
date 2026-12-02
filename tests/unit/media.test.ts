import { describe, expect, it } from "vitest";
import { fetchRemoteImage, isPrivateIp, processImage, sanitizeSvg, sniffImage } from "@/lib/media/store";

describe("внос на снимки от линк", () => {
  it("блокира вътрешни и частни адреси", () => {
    for (const ip of ["127.0.0.1", "10.0.0.5", "192.168.1.10", "172.16.0.1", "172.31.255.255", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])
      expect(isPrivateIp(ip), ip).toBe(true);
    for (const ip of ["8.8.8.8", "93.184.216.34", "172.32.0.1", "2606:4700:4700::1111"]) expect(isPrivateIp(ip), ip).toBe(false);
  });

  it("не сваля от localhost, вътрешни IP и неподдържани протоколи", async () => {
    await expect(fetchRemoteImage("http://127.0.0.1:3000/x.png")).rejects.toThrow(/не е позволен/);
    await expect(fetchRemoteImage("http://169.254.169.254/latest/meta-data")).rejects.toThrow(/не е позволен/);
    await expect(fetchRemoteImage("http://localhost/x.png")).rejects.toThrow();
    await expect(fetchRemoteImage("ftp://example.com/x.png")).rejects.toThrow(/http/);
    await expect(fetchRemoteImage("не е адрес")).rejects.toThrow(/Невалиден/);
  });

  it("разпознава формата по съдържанието, а не по разширението", () => {
    expect(sniffImage(Buffer.from("ffd8ffe000104a46494600", "hex"))).toBe("jpeg");
    expect(sniffImage(Buffer.from("89504e470d0a1a0a00000000", "hex"))).toBe("png");
    expect(sniffImage(Buffer.from("<html><body>", "utf8"))).toBeNull();
    expect(sniffImage(Buffer.from("MZ\x90\x00", "binary"))).toBeNull();
  });
});

describe("SVG лого", () => {
  const ok = '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n<svg width="120" height="40"><style>.a{fill:#b3295b}</style><path class="a" d="M0 0h10v10z"/></svg>';
  it("разпознава SVG (с xml заглавие и doctype)", () => {
    expect(sniffImage(Buffer.from(ok))).toBe("svg");
    expect(sniffImage(Buffer.from("<svg viewBox='0 0 1 1'></svg>"))).toBe("svg");
    expect(sniffImage(Buffer.from("<html><svg></svg></html>"))).toBeNull();
  });
  it("чисти заглавието, добавя xmlns и viewBox", () => {
    const out = sanitizeSvg(Buffer.from(ok));
    expect(out.startsWith("<svg")).toBe(true);
    expect(out).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(out).toContain('viewBox="0 0 120 40"');
    expect(out).not.toMatch(/DOCTYPE|<\?xml/);
  });
  it("отказва скриптове, събития и външни препратки", () => {
    for (const bad of [
      "<svg><script>alert(1)</script></svg>",
      '<svg onload="x()"></svg>',
      '<svg><a href="javascript:alert(1)"><rect/></a></svg>',
      '<svg><image href="https://evil.example/x.png"/></svg>',
      "<svg><foreignObject><div/></foreignObject></svg>",
      '<!DOCTYPE svg [<!ENTITY x "y">]><svg></svg>',
      "<svg><style>@import 'https://evil.example/a.css';</style></svg>",
    ]) expect(() => sanitizeSvg(Buffer.from(bad))).toThrow();
  });
  it("processImage връща image/svg+xml", async () => {
    const r = await processImage(Buffer.from(ok));
    expect(r.contentType).toBe("image/svg+xml");
    expect(r.ext).toBe("svg");
  });
});
