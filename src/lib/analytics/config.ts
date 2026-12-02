// Публични идентификатори. Четат се по време на работа (не се вграждат при билд), защото се въвеждат от админ панела.
// Валидират се по формат, защото стойността влиза в адрес на скрипт — празно/невалидно = инструментът е изключен.
const pick = (name: string, re: RegExp) => {
  const v = process.env[name];
  return v && re.test(v.trim()) ? v.trim() : "";
};

export type AnalyticsIds = { ga4: string; ads: string; adsLabel: string; pixel: string };

export const ga4Id = () => pick("NEXT_PUBLIC_GA4_ID", /^G-[A-Z0-9]{6,14}$/);
export const adsId = () => pick("NEXT_PUBLIC_GOOGLE_ADS_ID", /^AW-\d{6,12}$/);
export const adsPurchaseLabel = () => pick("NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL", /^[A-Za-z0-9_-]{6,40}$/);
export const pixelId = () => pick("NEXT_PUBLIC_META_PIXEL_ID", /^\d{6,20}$/);
export const analyticsIds = (): AnalyticsIds => ({ ga4: ga4Id(), ads: adsId(), adsLabel: adsPurchaseLabel(), pixel: pixelId() });
