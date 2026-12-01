// Статуси на поръчка и плащане + позволени преходи (чиста логика, тествана в tests/unit)
export const ORDER_STATUSES = ["new", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned", "refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ["pending", "paid", "failed", "cash_on_delivery", "collected", "partially_refunded", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const orderStatusLabel: Record<OrderStatus, string> = {
  new: "Нова",
  confirmed: "Потвърдена",
  processing: "Подготвя се",
  shipped: "Предадена на куриер",
  delivered: "Доставена",
  cancelled: "Отказана",
  returned: "Върната",
  refunded: "Възстановена сума",
};

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  pending: "Очаква плащане",
  paid: "Платена",
  failed: "Неуспешно плащане",
  cash_on_delivery: "Наложен платеж",
  collected: "Наложеният платеж е събран",
  partially_refunded: "Частично възстановена",
  refunded: "Възстановена",
};

const transitions: Record<OrderStatus, OrderStatus[]> = {
  new: ["confirmed", "processing", "cancelled"],
  confirmed: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  returned: ["refunded"],
  cancelled: [],
  refunded: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus) {
  return transitions[from].includes(to);
}

export const nextStatuses = (from: OrderStatus) => transitions[from];

// Какво вижда клиентът при проследяване (минимална информация)
export const publicSteps: { key: OrderStatus; label: string }[] = [
  { key: "new", label: "Приета" },
  { key: "processing", label: "Подготвя се" },
  { key: "shipped", label: "Предадена на куриер" },
  { key: "delivered", label: "Доставена" },
];

export function publicStepIndex(s: OrderStatus) {
  if (s === "confirmed") return 0;
  return publicSteps.findIndex((p) => p.key === s);
}
