export type OfferCode = string;

export type ProductImage = { src: string; alt: string };

export type Product = {
  id: string;
  slug: string;
  name: string;
  fullName: string;
  headline: string;
  subhead: string;
  description: string;
  minAge: number | null;
  images: ProductImage[];
  video: { src: string; poster: string } | null;
  gtin: string | null;
  contentConfirmed: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  categoryId: string | null;
  shortText: string;
  sortOrder: number;
  adultContent: boolean; // само за Google Merchant (adult=yes)
};

export type Category = {
  id: string;
  parentId: string | null;
  slug: string;
  name: string;
  description: string;
  image: string;
  seoTitle: string | null;
  seoDescription: string | null;
  sortOrder: number;
  active: boolean;
};

export type Offer = {
  id: string;
  productId: string;
  code: OfferCode;
  title: string;
  short: string;
  description: string;
  units: number;
  priceMinor: number;
  compareAtMinor: number | null;
  sku: string;
  badge: string | null;
  active: boolean;
  sortOrder: number;
};

export type CarrierCode = "econt" | "speedy";
export type DeliveryType = "office" | "address";
export type PaymentMethod = "cod" | "card";

export type ShippingSettings = {
  freeOverMinor: number | null; // null = без безплатна доставка
  codFeeMinor: number;
  handlingText: string; // напр. „Изпращаме до 1 работен ден“
  transitText: string; // напр. „1 – 3 работни дни“
  confirmed: boolean; // търговецът е потвърдил тарифите и сроковете
  sender: { name: string; phone: string; city: string; postcode: string; officeCode: string; address: string };
  autoCreateWaybill: boolean;
  parcelWeightKg: number;
  carriers: Record<CarrierCode, { enabled: boolean; officeMinor: number; addressMinor: number }>;
};

export type StoreSettings = {
  mode: "preview" | "live";
  salesEnabled: boolean;
  termsVersion: string;
  consentVersion: string;
  legalReviewed: boolean;
  nextOrderPercent: number; // 0 = без код за следваща поръчка
};

export type CompanySettings = { legalName: string; eik: string; vatNumber: string; address: string; manager: string };

export type ContactSettings = {
  phone: string;
  email: string;
  viber: string;
  workingHours: string;
  social: { instagram: string; facebook: string; tiktok: string };
};

export type BrandSettings = { logoUrl: string; logoHeight: number; faviconUrl: string; snow: boolean };

// Долният ред на сайта (футър) — въвежда се от админ панела
export type FooterSettings = { copyright: string; creditName: string; creditUrl: string };

export type AutomationSettings = {
  cartEnabled: boolean;
  cartDelaysHours: [number, number, number]; // след колко часа се пращат 3-те напомняния
  cartDiscountPercent: number; // 0 = без код в третото писмо
  reviewEnabled: boolean;
  reviewDelayDays: number; // след колко дни от доставката се иска отзив
};

export type WeeklySettings = {
  enabled: boolean;
  weekday: number; // 1 = понеделник … 7 = неделя (часова зона София)
  hour: number; // най-рано от кой час (0–23)
  subject: string;
  title: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
};

export type Settings = {
  store: StoreSettings;
  brand: BrandSettings;
  footer: FooterSettings;
  automation: AutomationSettings;
  weekly: WeeklySettings;
  company: CompanySettings;
  contact: ContactSettings;
  shipping: ShippingSettings;
};

export type Content = {
  hero: { eyebrow: string; title: string; accent: string; titleEnd: string };
  trust: string[];
  benefits: { eyebrow: string; title: string; text: string; image: string; alt: string }[];
  howItWorks: { title: string; accent: string; intro: string; steps: { title: string; text: string }[] };
  specs: { title: string; image: string; alt: string; rows: [string, string][] };
  discreet: { title: string; accent: string; points: string[]; image: string; alt: string };
  faq: { q: string; a: string }[];
  finalCta: { eyebrow: string; title: string; accent: string; note: string };
};

export type PublicReview = {
  id: string;
  author: string;
  city: string | null;
  rating: number;
  title: string;
  body: string;
  date: string;
  verified: boolean;
};

export type Inventory = { stock: number; trackStock: boolean };

// Продукт с пакетите и наличността му
export type CatalogProduct = { product: Product; offers: Offer[]; inventory: Inventory };

export type StoreData = {
  // Основният (водещ) продукт — показва се на началната страница
  product: Product;
  offers: Offer[];
  inventory: Inventory;
  // Всички активни продукти (включително водещия) и категориите
  catalog: CatalogProduct[];
  categories: Category[];
  settings: Settings;
  content: Content;
  reviews: PublicReview[];
  fromDatabase: boolean;
};

// Публичната (несекретна) част, която се подава на клиентските компоненти
export type ClientStore = {
  product: Pick<Product, "name" | "fullName" | "images" | "minAge">;
  // Пакетите на ВСИЧКИ активни продукти (количката може да е смесена)
  offers: Offer[];
  // За ред в количката: име/снимка по продукт
  products: Record<string, { name: string; slug: string; image: string | null; soldOut: boolean }>;
  shipping: ShippingSettings;
  salesEnabled: boolean;
  mainProductId: string;
  contact: Pick<ContactSettings, "phone" | "email">;
  consentVersion: string;
};
