import { describe, expect, it } from "vitest";
import { orderSchema } from "@/lib/validation";

describe("атрибуция в поръчката", () => {
  const base = {
    idempotencyKey: "9f1c1c0e-6b1f-4c63-9d19-2a7b1e0b9c11",
    firstName: "Иван", lastName: "Петров", phone: "0888123456", email: "i@example.com",
    carrier: "econt", deliveryType: "office", officeCode: "1", officeName: "Офис", city: "София",
    payment: "cod", terms: true, adult: true, lines: [{ code: "single", qty: 1 }],
  };
  it("приема gclid и ga_client_id", () => {
    const r = orderSchema.parse({ ...base, attribution: { gclid: "abc123", ga_client_id: "1234567890.1700000000", utm_source: "google" } });
    expect(r.attribution?.gclid).toBe("abc123");
    expect(r.attribution?.ga_client_id).toBe("1234567890.1700000000");
  });
  it("отхвърля невалиден ga_client_id (защита от мърсотия в базата)", () => {
    expect(orderSchema.safeParse({ ...base, attribution: { ga_client_id: "<script>" } }).success).toBe(false);
  });
});
