// Чиста (без странични ефекти) логика за цени — използва се от сървъра (източник на истина)
// и от браузъра само за показване. Всички суми са в евроценти.
import type { CarrierCode, DeliveryType, Offer, PaymentMethod, ShippingSettings } from "@/lib/types";

export type CartLine = { code: string; qty: number };

export type DiscountRule = {
  code: string;
  kind: "percent" | "fixed";
  value: number; // процент или евроценти
  minOrderMinor: number;
  allowedOfferCodes: string[] | null;
};

export type QuoteItem = { offer: Offer; qty: number; unitMinor: number; lineMinor: number };

export type Quote = {
  items: QuoteItem[];
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  codFeeMinor: number;
  totalMinor: number;
  freeShipping: boolean;
  discountError: string | null;
};

export const MAX_QTY = 10;

export class PricingError extends Error {}

export function buildItems(lines: CartLine[], offers: Offer[]): QuoteItem[] {
  const merged = new Map<string, number>();
  for (const l of lines) merged.set(l.code, (merged.get(l.code) ?? 0) + l.qty);
  const items: QuoteItem[] = [];
  for (const [code, qty] of merged) {
    const offer = offers.find((o) => o.code === code && o.active);
    if (!offer) throw new PricingError(`Пакетът „${code}“ не е наличен`);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) throw new PricingError("Невалидно количество");
    items.push({ offer, qty, unitMinor: offer.priceMinor, lineMinor: offer.priceMinor * qty });
  }
  if (!items.length) throw new PricingError("Количката е празна");
  return items;
}

export function discountFor(items: QuoteItem[], rule: DiscountRule | null): { amount: number; error: string | null } {
  if (!rule) return { amount: 0, error: null };
  const subtotal = items.reduce((s, i) => s + i.lineMinor, 0);
  if (subtotal < rule.minOrderMinor) return { amount: 0, error: "Сумата на поръчката е под минималната за този код" };
  const eligible = items
    .filter((i) => !rule.allowedOfferCodes || rule.allowedOfferCodes.includes(i.offer.code))
    .reduce((s, i) => s + i.lineMinor, 0);
  if (!eligible) return { amount: 0, error: "Кодът не важи за избраните пакети" };
  const amount = rule.kind === "percent" ? Math.floor((eligible * rule.value) / 100) : Math.min(rule.value, eligible);
  return { amount, error: null };
}

export function shippingFor(
  afterDiscountMinor: number,
  shipping: ShippingSettings,
  carrier: CarrierCode,
  type: DeliveryType,
): { amount: number; free: boolean } {
  const c = shipping.carriers[carrier];
  if (!c?.enabled) throw new PricingError("Избраният куриер не е наличен");
  if (shipping.freeOverMinor !== null && afterDiscountMinor >= shipping.freeOverMinor) return { amount: 0, free: true };
  return { amount: type === "office" ? c.officeMinor : c.addressMinor, free: false };
}

export function quote(args: {
  lines: CartLine[];
  offers: Offer[];
  shipping: ShippingSettings;
  carrier: CarrierCode;
  deliveryType: DeliveryType;
  payment: PaymentMethod;
  discount: DiscountRule | null;
}): Quote {
  const items = buildItems(args.lines, args.offers);
  const subtotalMinor = items.reduce((s, i) => s + i.lineMinor, 0);
  const d = discountFor(items, args.discount);
  const afterDiscount = subtotalMinor - d.amount;
  const sh = shippingFor(afterDiscount, args.shipping, args.carrier, args.deliveryType);
  const codFeeMinor = args.payment === "cod" ? args.shipping.codFeeMinor : 0;
  return {
    items,
    subtotalMinor,
    discountMinor: d.amount,
    shippingMinor: sh.amount,
    codFeeMinor,
    totalMinor: afterDiscount + sh.amount + codFeeMinor,
    freeShipping: sh.free,
    discountError: d.error,
  };
}

// Сума само на продуктите (за количката, преди да е избрана доставка)
export function linesSubtotal(lines: CartLine[], offers: Offer[]) {
  return lines.reduce((s, l) => {
    const o = offers.find((x) => x.code === l.code);
    return o ? s + o.priceMinor * l.qty : s;
  }, 0);
}
