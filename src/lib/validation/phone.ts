// Нормализира български телефон към 359XXXXXXXXX. Връща null при невалиден номер.
export function normalizePhone(input: string): string | null {
  let d = input.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "359" + d.slice(1);
  if (!d.startsWith("359")) return null;
  const rest = d.slice(3);
  // мобилни: 8[7-9]XXXXXXX (9 цифри); стационарни: 2XXXXXXX или кодове 3–9 с 8–9 цифри
  if (/^8[789]\d{7}$/.test(rest) || /^[2-9]\d{7,8}$/.test(rest)) return d;
  return null;
}

export const displayPhone = (n: string) => (n.startsWith("359") ? "0" + n.slice(3) : n);

export const maskPhone = (n: string) => displayPhone(n).replace(/^(\d{3})\d+(\d{3})$/, "$1****$2");

export const maskEmail = (e: string) => e.replace(/^(.)(.*)(@.*)$/, (_, a, b, c) => a + "*".repeat(Math.min(b.length, 6)) + c);
