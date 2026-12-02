"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-store";
import type { CartLine } from "@/lib/pricing";

// Връща съдържанието на количката от имейла и препраща към поръчката
export function Restore({ lines }: { lines: CartLine[] | null }) {
  const router = useRouter();
  useEffect(() => {
    if (!lines?.length) return;
    useCart.setState({ lines: lines.slice(0, 10).map((l) => ({ code: l.code, qty: Math.min(10, Math.max(1, l.qty)) })) });
    router.replace("/porachka");
  }, [lines, router]);
  if (lines?.length) return <div className="shell py-20 text-center text-ink-soft">Възстановяваме количката ви…</div>;
  return (
    <div className="shell py-20 text-center">
      <h1 className="font-display text-3xl">Връзката вече не е активна</h1>
      <p className="mx-auto mt-3 max-w-md text-ink-soft">Количката не може да бъде възстановена, но можете да изберете пакет отново.</p>
      <Link href="/" className="btn-primary mt-6 inline-flex h-12 px-8">Към магазина</Link>
    </div>
  );
}
