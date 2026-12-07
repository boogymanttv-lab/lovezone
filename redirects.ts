// 301 пренасочвания от стария Shopify сайт към новите страници.
// Преди смяна на домейна: изтеглете всички индексирани URL адреси (Google Search Console -> Pages,
// или https://lovezonebg.com/sitemap.xml от Shopify) и добавете липсващите тук.
type Redirect = { source: string; destination: string; permanent: true };

export const shopifyRedirects: Redirect[] = [
  // Продукти и колекции -> главната продуктова страница
  { source: "/products/:slug*", destination: "/", permanent: true },
  { source: "/collections/:slug*", destination: "/magazin", permanent: true },
  { source: "/collections", destination: "/magazin", permanent: true },
  // Количка / checkout на Shopify
  { source: "/cart", destination: "/porachka", permanent: true },
  { source: "/checkouts/:path*", destination: "/porachka", permanent: true },
  // Стандартни Shopify страници
  { source: "/pages/contact", destination: "/kontakti", permanent: true },
  { source: "/pages/kontakti", destination: "/kontakti", permanent: true },
  { source: "/pages/faq", destination: "/faq", permanent: true },
  { source: "/pages/dostavka", destination: "/dostavka-i-plashtane", permanent: true },
  { source: "/pages/shipping", destination: "/dostavka-i-plashtane", permanent: true },
  { source: "/policies/shipping-policy", destination: "/dostavka-i-plashtane", permanent: true },
  { source: "/policies/refund-policy", destination: "/vrashtane-i-zamyana", permanent: true },
  { source: "/policies/terms-of-service", destination: "/obshti-usloviya", permanent: true },
  { source: "/policies/privacy-policy", destination: "/poveritelnost", permanent: true },
  { source: "/policies/contact-information", destination: "/kontakti", permanent: true },
  { source: "/account/:path*", destination: "/prosledi-porachka", permanent: true },
  // Англоезична версия, търсачка и блог-емисия на Shopify; адрес „магазин“, изписан на кирилица
  { source: "/en/cart", destination: "/porachka", permanent: true },
  { source: "/en", destination: "/", permanent: true },
  { source: "/en/:path*", destination: "/", permanent: true },
  { source: "/search", destination: "/magazin", permanent: true },
  { source: "/blogs/:path*", destination: "/blog", permanent: true },
  { source: "/%D0%BC%D0%B0%D0%B3%D0%B0%D0%B7%D0%B8%D0%BD", destination: "/magazin", permanent: true },
  // НЕ пренасочваме всичко неизвестно към началната страница (soft-404). Добавете точни адреси
  // от експорта на Shopify / Google Search Console — по един ред за всеки реален стар URL.
];
