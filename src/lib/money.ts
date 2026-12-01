// Всички суми са цели числа в евроценти. Никакви float изчисления за пари.
export const CURRENCY = "EUR" as const;

const fmt = new Intl.NumberFormat("bg-BG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatMoney = (minor: number) => `${fmt.format(minor / 100)} €`;

export const toMajor = (minor: number) => Math.round(minor) / 100;

// „29,90“ / „29.90“ / „29“ → 2990; невалидно → null
export function parseMoney(input: string): number | null {
  const s = input.trim().replace(/\s|€/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [a, b = ""] = s.split(".");
  return Number(a) * 100 + Number((b + "00").slice(0, 2));
}

export const percentOf = (minor: number, percent: number) => Math.floor((minor * percent) / 100);
