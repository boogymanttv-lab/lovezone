// Публични идентификатори (NEXT_PUBLIC_* се вграждат при билд). Валидират се по формат,
// защото стойността влиза в адрес на скрипт — празно/невалидно = инструментът е изключен.
const pick = (v: string | undefined, re: RegExp) => (v && re.test(v.trim()) ? v.trim() : "");

export const GA4_ID = pick(process.env.NEXT_PUBLIC_GA4_ID, /^G-[A-Z0-9]{6,14}$/);
export const ADS_ID = pick(process.env.NEXT_PUBLIC_GOOGLE_ADS_ID, /^AW-\d{6,12}$/);
export const ADS_PURCHASE_LABEL = pick(process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL, /^[A-Za-z0-9_-]{6,40}$/);
export const PIXEL_ID = pick(process.env.NEXT_PUBLIC_META_PIXEL_ID, /^\d{6,20}$/);
