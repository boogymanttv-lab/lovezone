export type Role = "owner" | "admin" | "operator" | "fulfillment";

export type Permission =
  | "orders.view"
  | "orders.manage"
  | "orders.export"
  | "shipments.manage"
  | "payments.view"
  | "payments.refund"
  | "catalog.manage"
  | "inventory.manage"
  | "promotions.manage"
  | "content.manage"
  | "reviews.manage"
  | "seo.manage"
  | "settings.manage"
  | "integrations.manage"
  | "users.manage"
  | "audit.view"
  | "messages.view"
  | "marketing.manage"
  | "dashboard.finance";

const matrix: Record<Role, Permission[]> = {
  owner: [
    "orders.view", "orders.manage", "orders.export", "shipments.manage", "payments.view", "payments.refund", "catalog.manage",
    "inventory.manage", "promotions.manage", "content.manage", "reviews.manage", "seo.manage", "settings.manage",
    "integrations.manage", "users.manage", "audit.view", "messages.view", "dashboard.finance", "marketing.manage",
  ],
  admin: [
    "orders.view", "orders.manage", "orders.export", "shipments.manage", "payments.view", "catalog.manage", "inventory.manage",
    "promotions.manage", "content.manage", "reviews.manage", "seo.manage", "messages.view", "dashboard.finance", "marketing.manage",
  ],
  operator: ["orders.view", "orders.manage", "shipments.manage", "payments.view", "messages.view"],
  fulfillment: ["orders.view", "shipments.manage", "inventory.manage"],
};

export const can = (role: Role, p: Permission) => matrix[role].includes(p);

export const roleLabel: Record<Role, string> = {
  owner: "Собственик",
  admin: "Администратор",
  operator: "Оператор",
  fulfillment: "Изпълнение (склад)",
};
