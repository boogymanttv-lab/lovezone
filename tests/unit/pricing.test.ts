import { describe, expect, it } from "vitest";
import { defaultOffers, defaultSettings } from "@/data/defaults";
import { PricingError, quote, discountFor, buildItems } from "@/lib/pricing";

const base = { offers: defaultOffers, shipping: defaultSettings.shipping, carrier: "econt" as const, deliveryType: "office" as const, payment: "cod" as const, discount: null };

describe("pricing", () => {
  it("смята междинна сума, доставка и общо в евроценти", () => {
    const q = quote({ ...base, lines: [{ code: "single", qty: 1 }] });
    expect(q.subtotalMinor).toBe(2990);
    expect(q.shippingMinor).toBe(350);
    expect(q.totalMinor).toBe(3340);
  });

  it("безплатна доставка над прага (след отстъпката)", () => {
    expect(quote({ ...base, lines: [{ code: "duo", qty: 1 }] }).shippingMinor).toBe(0);
    const q = quote({ ...base, lines: [{ code: "single", qty: 1 }, { code: "gift", qty: 1 }], discount: { code: "X", kind: "percent", value: 50, minOrderMinor: 0, allowedOfferCodes: null } });
    expect(q.subtotalMinor - q.discountMinor).toBeLessThan(4000);
    expect(q.shippingMinor).toBe(350);
  });

  it("процентна отстъпка закръгля надолу, без float грешки", () => {
    const q = quote({ ...base, lines: [{ code: "duo", qty: 1 }], discount: { code: "L10", kind: "percent", value: 10, minOrderMinor: 0, allowedOfferCodes: null } });
    expect(q.discountMinor).toBe(499);
    expect(Number.isInteger(q.totalMinor)).toBe(true);
  });

  it("фиксирана отстъпка не надвишава сумата", () => {
    const items = buildItems([{ code: "single", qty: 1 }], defaultOffers);
    expect(discountFor(items, { code: "F", kind: "fixed", value: 999999, minOrderMinor: 0, allowedOfferCodes: null }).amount).toBe(2990);
  });

  it("минимална стойност и ограничение по пакети", () => {
    const items = buildItems([{ code: "single", qty: 1 }], defaultOffers);
    expect(discountFor(items, { code: "M", kind: "percent", value: 10, minOrderMinor: 5000, allowedOfferCodes: null }).error).toBeTruthy();
    expect(discountFor(items, { code: "A", kind: "percent", value: 10, minOrderMinor: 0, allowedOfferCodes: ["duo"] }).error).toBeTruthy();
  });

  it("такса наложен платеж само при COD", () => {
    const shipping = { ...defaultSettings.shipping, codFeeMinor: 150 };
    expect(quote({ ...base, shipping, lines: [{ code: "single", qty: 1 }] }).codFeeMinor).toBe(150);
    expect(quote({ ...base, shipping, payment: "card", lines: [{ code: "single", qty: 1 }] }).codFeeMinor).toBe(0);
  });

  it("отхвърля непознат пакет, невалидно количество и изключен куриер", () => {
    expect(() => quote({ ...base, lines: [{ code: "nope", qty: 1 }] })).toThrow(PricingError);
    expect(() => quote({ ...base, lines: [{ code: "single", qty: 11 }] })).toThrow(PricingError);
    expect(() => quote({ ...base, lines: [{ code: "single", qty: 0.5 }] })).toThrow(PricingError);
    const shipping = { ...defaultSettings.shipping, carriers: { ...defaultSettings.shipping.carriers, econt: { enabled: false, officeMinor: 0, addressMinor: 0 } } };
    expect(() => quote({ ...base, shipping, lines: [{ code: "single", qty: 1 }] })).toThrow(PricingError);
  });

  it("обединява повторени редове за един пакет", () => {
    const q = quote({ ...base, lines: [{ code: "single", qty: 1 }, { code: "single", qty: 2 }] });
    expect(q.items).toHaveLength(1);
    expect(q.items[0].qty).toBe(3);
  });
});
