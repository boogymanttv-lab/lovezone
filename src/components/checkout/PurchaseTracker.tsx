"use client";
import { useEffect } from "react";
import { useCart } from "@/lib/cart-store";
import { track } from "@/lib/analytics/client";

// Пита сървърния ledger дали purchase за тази поръчка вече е изпратен. Само първото отваряне изпраща.
export function PurchaseTracker({ token, confirmed }: { token: string; confirmed: boolean }) {
  const clear = useCart((s) => s.clear);
  useEffect(() => {
    if (!confirmed) return;
    clear();
    fetch("/api/orders/purchase-event", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) })
      .then((r) => r.json())
      .then((j) => j.fire && track.purchase(j))
      .catch(() => {});
  }, [token, confirmed, clear]);
  return null;
}
