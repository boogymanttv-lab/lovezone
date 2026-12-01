import "server-only";
import { stripeProvider } from "./stripe";
import type { PaymentProvider } from "./types";

// Смяната на платежен оператор (напр. myPOS, Borica, Paysera) = нов адаптер със същия интерфейс.
const providers: Record<string, PaymentProvider> = { stripe: stripeProvider };

export function cardProvider(): PaymentProvider | null {
  const p = providers[process.env.PAYMENT_PROVIDER || "stripe"];
  return p && p.configured() ? p : null;
}

export const providerByName = (name: string) => providers[name] ?? null;
