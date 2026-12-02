"use client";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-store";
import { useStore } from "@/components/shared/StoreProvider";

// „Поръчай пак“: пакетите се връщат в количката (само такива, които още се продават)
export function ReorderButton({ items }: { items: { code: string; quantity: number }[] }) {
  const router = useRouter();
  const { offers } = useStore();
  return (
    <button
      type="button"
      className="btn-secondary h-10 px-5 text-[13px]"
      onClick={() => {
        const valid = new Set(offers.map((o) => o.code));
        const lines = items.filter((i) => valid.has(i.code)).map((i) => ({ code: i.code, qty: Math.min(10, i.quantity) }));
        if (!lines.length) return router.push("/#paketi");
        useCart.setState({ lines });
        router.push("/porachka");
      }}
    >
      Поръчай пак
    </button>
  );
}
