import { describe, expect, it } from "vitest";
import { fetchRemoteImage, isPrivateIp, sniffImage } from "@/lib/media/store";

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
