export type CheckoutRequest = {
  orderId: string;
  orderNumber: string;
  email: string | null;
  items: { name: string; quantity: number; unitMinor: number }[];
  shippingMinor: number;
  codFeeMinor: number;
  discountMinor: number;
  totalMinor: number;
  successUrl: string;
  cancelUrl: string;
};

export type WebhookResult =
  | { kind: "ignored"; eventId: string; type: string }
  | { kind: "payment"; eventId: string; type: string; reference: string; status: "paid" | "failed"; amountMinor: number; currency: string; orderId: string | null };

export interface PaymentProvider {
  name: string;
  configured(): boolean;
  createCheckout(r: CheckoutRequest): Promise<{ reference: string; url: string }>;
  // Проверява подписа и превежда събитието в общ формат
  parseWebhook(rawBody: string, headers: Headers): Promise<WebhookResult>;
  // Server-side проверка на състоянието (резервен вариант, ако webhook закъснее)
  retrieve(reference: string): Promise<{ status: "paid" | "pending" | "failed" | "expired"; amountMinor: number; currency: string; url: string | null }>;
  refund(reference: string, amountMinor: number): Promise<{ reference: string; status: "succeeded" | "pending" | "failed" }>;
}
