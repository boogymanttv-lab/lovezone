// Адреси на продуктите и категориите. Водещият продукт остава на старите адреси (/ и /produkt).
export const productPath = (slug: string, flagshipSlug: string) => (slug === flagshipSlug ? "/produkt" : `/produkt/${slug}`);
export const categoryPath = (slug: string) => `/kategoria/${slug}`;
export const SHOP_PATH = "/magazin";
