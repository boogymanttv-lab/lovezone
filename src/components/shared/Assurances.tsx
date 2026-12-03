import type { ShippingSettings } from "@/lib/types";

// Отметки под бутоните — редуват се малинова и циан, както в макета
export function Assurances({ shipping, className = "" }: { shipping: ShippingSettings; className?: string }) {
  const items = ["Дискретна опаковка", `Доставка ${shipping.transitText}`, "Наложен платеж или карта", "14 дни право на връщане"];
  const tone = ["text-wine", "text-gold", "text-gold", "text-wine"];
  return (
    <ul className={`grid grid-cols-2 gap-x-4 gap-y-2.5 text-[12.5px] text-ink md:text-[13px] ${className}`}>
      {items.map((t, i) => (
        <li key={t} className="flex items-center gap-2">
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${tone[i]}`}>
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <path d="m8 12.5 3 3 6-7" />
          </svg>
          {t}
        </li>
      ))}
    </ul>
  );
}
