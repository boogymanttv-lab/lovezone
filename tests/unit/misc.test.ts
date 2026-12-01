import { describe, expect, it } from "vitest";
import { normalizePhone, maskEmail } from "@/lib/validation/phone";
import { parseMoney, formatMoney } from "@/lib/money";
import { canTransition, publicStepIndex } from "@/lib/orders/status";
import { base32Encode, totpCode, verifyTotp } from "@/lib/auth/totp";
import { can } from "@/lib/auth/permissions";
import { orderSchema } from "@/lib/validation";

describe("телефони", () => {
  it.each([
    ["0888 123 456", "359888123456"],
    ["+359 88 812 3456", "359888123456"],
    ["00359888123456", "359888123456"],
    ["02 987 6543", "35929876543"],
  ])("%s → %s", (i, o) => expect(normalizePhone(i)).toBe(o));
  it.each(["123", "+44 7700 900123", "0888"])("отхвърля %s", (i) => expect(normalizePhone(i)).toBeNull());
  it("маскира имейл", () => expect(maskEmail("ivan@example.com")).toBe("i***@example.com"));
});

describe("пари", () => {
  it("парсва евро без float", () => {
    expect(parseMoney("29,90")).toBe(2990);
    expect(parseMoney("0.1")).toBe(10);
    expect(parseMoney("29")).toBe(2900);
    expect(parseMoney("1,999")).toBeNull();
    expect(parseMoney("-5")).toBeNull();
  });
  it("форматира", () => expect(formatMoney(4491)).toMatch(/44,91\s€/));
});

describe("статуси", () => {
  it("позволени и забранени преходи", () => {
    expect(canTransition("new", "processing")).toBe(true);
    expect(canTransition("shipped", "delivered")).toBe(true);
    expect(canTransition("delivered", "new")).toBe(false);
    expect(canTransition("cancelled", "shipped")).toBe(false);
    expect(publicStepIndex("confirmed")).toBe(0);
    expect(publicStepIndex("cancelled")).toBe(-1);
  });
});

describe("TOTP (RFC 6238)", () => {
  const secret = base32Encode(Buffer.from("12345678901234567890"));
  it("тестов вектор T=59s", () => expect(totpCode(secret, 59_000)).toBe("287082"));
  it("приема ±1 прозорец, отхвърля грешен", () => {
    const now = 1_700_000_000_000;
    expect(verifyTotp(secret, totpCode(secret, now - 30_000), now)).toBe(true);
    expect(verifyTotp(secret, "000000", now)).toBe(totpCode(secret, now) === "000000");
    expect(verifyTotp(secret, "abc", now)).toBe(false);
  });
});

describe("роли", () => {
  it("операторът не може да възстановява суми и да управлява потребители", () => {
    expect(can("operator", "payments.refund")).toBe(false);
    expect(can("operator", "users.manage")).toBe(false);
    expect(can("fulfillment", "shipments.manage")).toBe(true);
    expect(can("admin", "payments.refund")).toBe(false);
    expect(can("owner", "payments.refund")).toBe(true);
  });
});

describe("валидация на поръчка", () => {
  const ok = {
    idempotencyKey: "6f1c2c7e-6b6a-4b7c-9d2a-1f9b8e7d6c5b",
    firstName: "Иван", lastName: "Петров", phone: "0888123456", carrier: "econt", deliveryType: "office",
    officeName: "София", city: "София", payment: "cod", terms: true, adult: true, lines: [{ code: "single", qty: 1 }],
  };
  it("приема валидна", () => expect(orderSchema.safeParse(ok).success).toBe(true));
  it("изисква имейл при карта", () => expect(orderSchema.safeParse({ ...ok, payment: "card" }).success).toBe(false));
  it("изисква адрес при доставка до адрес", () => expect(orderSchema.safeParse({ ...ok, deliveryType: "address" }).success).toBe(false));
  it("изисква общи условия и 18+", () => {
    expect(orderSchema.safeParse({ ...ok, terms: false }).success).toBe(false);
    expect(orderSchema.safeParse({ ...ok, adult: false }).success).toBe(false);
  });
  it("игнорира подадени от клиента цени (няма такова поле)", () => {
    const r = orderSchema.safeParse({ ...ok, total: 1, priceMinor: 1 });
    expect(r.success && !("total" in r.data)).toBe(true);
  });
});
