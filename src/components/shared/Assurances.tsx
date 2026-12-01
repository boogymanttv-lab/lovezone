import type { ShippingSettings } from "@/lib/types";

export function Assurances({ shipping, className = "" }: { shipping: ShippingSettings; className?: string }) {
  const items = ["Неутрална опаковка", `Доставка ${shipping.transitText}`, "Наложен платеж или карта", "14 дни право на отказ"];
  return (
    <ul className={`grid grid-cols-2 gap-x-4 gap-y-2 text-[12.5px] text-ink-soft ${className}`}>
      {items.map((t) => (
        <li key={t} className="flex items-center gap-2">
          <span aria-hidden className="h-px w-3 bg-gold" />
          {t}
        </li>
      ))}
    </ul>
  );
}
