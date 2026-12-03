// ЧЕРНОВА по подразбиране. Използва се за първоначално попълване на базата (npm run db:seed)
// и като резервен вариант, ако базата не е свързана (локална разработка).
// ВСИЧКО тук е редактируемо от админ панела. Продуктовите твърдения са ПРИМЕРНИ, докато
// търговецът не ги потвърди (product.contentConfirmed) — сайтът остава в режим „Предварителен преглед“.
import type { Content, Offer, Product, Settings } from "@/lib/types";

export const defaultProduct: Product = {
  id: "00000000-0000-0000-0000-000000000001",
  slug: "lovezone",
  name: "LoveZone",
  fullName: "LoveZone — настолна игра за двойки",
  headline: "Вечер за двама, която не прилича на никоя друга",
  subhead:
    "Карти с въпроси, предизвикателства и малки признания, подредени в нива — от първата усмивка до най-близкия момент. За двойки, които искат да се опознаят отново.",
  description: "",
  minAge: 18,
  images: [
    { src: "/images/gallery-1.jpg", alt: "Настолната игра LoveZone в кутия до две чаши вино" },
    { src: "/images/gallery-2.jpg", alt: "Двойка играе LoveZone вечер" },
    { src: "/images/gallery-3.jpg", alt: "Детайл от кутията на LoveZone" },
    { src: "/images/gallery-4.jpg", alt: "Съдържанието на LoveZone — карти, зарове и пясъчен часовник" },
    { src: "/images/gallery-5.jpg", alt: "Подаръчната опаковка на LoveZone" },
  ],
  video: null,
  gtin: null,
  contentConfirmed: false,
  categoryId: null,
  shortText: "Настолна игра за двойки с карти в няколко нива.",
  sortOrder: 0,
  adultContent: false,
  seoTitle: "LoveZone — настолна игра за двойки | Дискретна доставка",
  seoDescription:
    "LoveZone е настолна игра за двойки с карти в няколко нива. Дискретна опаковка, доставка с Еконт и Спиди, наложен платеж или карта.",
};

export const defaultOffers: Offer[] = [
  { id: "00000000-0000-0000-0000-0000000000a1", productId: "00000000-0000-0000-0000-000000000001", code: "single", title: "LoveZone", short: "1 игра", description: "Пълната игра в една кутия.", units: 1, priceMinor: 2990, compareAtMinor: null, sku: "LZ-1", badge: null, active: true, sortOrder: 1 },
  { id: "00000000-0000-0000-0000-0000000000a2", productId: "00000000-0000-0000-0000-000000000001", code: "duo", title: "За нас и приятелите", short: "2 игри", description: "Една за вас и една за подарък на приятелска двойка.", units: 2, priceMinor: 4990, compareAtMinor: 5980, sku: "LZ-2", badge: "Най-изгоден", active: true, sortOrder: 2 },
  { id: "00000000-0000-0000-0000-0000000000a3", productId: "00000000-0000-0000-0000-000000000001", code: "gift", title: "Подаръчен сет", short: "Подарък", description: "Играта в подаръчна опаковка с картичка.", units: 1, priceMinor: 3990, compareAtMinor: null, sku: "LZ-GIFT", badge: "За подарък", active: true, sortOrder: 3 },
];

export const defaultSettings: Settings = {
  store: { mode: "preview", salesEnabled: true, termsVersion: "2026-12-01", consentVersion: "2026-12-01", legalReviewed: false, nextOrderPercent: 10 },
  footer: { copyright: "Copyright Reserved by LoveZone", creditName: "", creditUrl: "" },
  brand: { logoUrl: "", logoHeight: 40, faviconUrl: "", snow: true },
  weekly: {
    enabled: false,
    weekday: 5,
    hour: 8,
    subject: "Идея за вашата вечер",
    title: "Идея за тази седмица",
    body: "Подарете си час само за двама — без телефони и без бързане.\n\nИзберете тема, налейте нещо вкусно и оставете играта да ви води.",
    ctaLabel: "Към играта",
    ctaUrl: "",
  },
  automation: { cartEnabled: true, cartDelaysHours: [1, 24, 72], cartDiscountPercent: 10, reviewEnabled: true, reviewDelayDays: 5 },
  company: { legalName: "", eik: "", vatNumber: "", address: "", manager: "" },
  contact: { phone: "", email: "", viber: "", workingHours: "", social: { instagram: "", facebook: "", tiktok: "" } },
  shipping: {
    freeOverMinor: 4000,
    codFeeMinor: 0,
    handlingText: "Изпращаме до 1 работен ден",
    transitText: "1 – 3 работни дни",
    confirmed: false,
    sender: { name: "", phone: "", city: "", postcode: "", officeCode: "", address: "" },
    autoCreateWaybill: false,
    parcelWeightKg: 0.6,
    carriers: {
      econt: { enabled: true, officeMinor: 350, addressMinor: 490 },
      speedy: { enabled: true, officeMinor: 360, addressMinor: 520 },
    },
  },
};

export const defaultContent: Content = {
  hero: { eyebrow: "Настолна игра за двойки", title: "LoveZone —", accent: "вечер", titleEnd: "за двама" },
  trust: ["Пратка в неутрална опаковка", "Наложен платеж или карта", "Еконт и Спиди", "14 дни право на отказ"],
  benefits: [
    { eyebrow: "Без екрани", title: "Една вечер, в която сте само двамата", text: "LoveZone ви връща на масата — един срещу друг, без известия. Въпросите отварят теми, до които рядко стигате в ежедневието.", image: "/images/gallery-2.jpg", alt: "Двойка се смее, докато играе LoveZone" },
    { eyebrow: "Нива", title: "От първата усмивка до най-близкия момент", text: "Картите са подредени в нива. Вие решавате колко далеч да стигнете — играта следва вашето темпо.", image: "/images/gallery-4.jpg", alt: "Тестета карти на LoveZone" },
    { eyebrow: "Подарък", title: "Създадена да бъде подарена", text: "Опаковката е направена така, че играта да изглежда като подарък още преди да е отворена.", image: "/images/gallery-3.jpg", alt: "Детайл на кутията на LoveZone" },
  ],
  howItWorks: {
    title: "Три стъпки.",
    accent: "Без сложни правила.",
    intro: "Обяснението отнема по-малко от минута. Останалото е само между вас двамата.",
    steps: [
      { title: "Изберете ниво", text: "Започнете с леките въпроси. Когато сте готови, преминете към следващото ниво." },
      { title: "Изтеглете карта", text: "Редувайте се, отговаряйте и изпълнявайте — без телефони и без бързане." },
      { title: "Завършете вечерта", text: "Когато изиграете картите си, вие решавате как да продължи вечерта." },
    ],
  },
  specs: {
    title: "Какво има в кутията",
    image: "/images/gallery-4.jpg",
    alt: "Съдържанието на кутията LoveZone, подредено на маса",
    rows: [
      ["Играчи", "2"],
      ["Възраст", "18+"],
      ["Съдържание", "[ПОПЪЛНЕТЕ: брой карти, зарове, аксесоари]"],
      ["Размер на кутията", "[ПОПЪЛНЕТЕ]"],
      ["Език", "Български"],
    ],
  },
  discreet: {
    title: "Неутрална опаковка,",
    accent: "без надписи за съдържанието",
    points: [
      "Обикновена кутия без лого и без изображения на продукта.",
      "В описанието на пратката пише „Настолна игра“. Данните на подателя присъстват, както изисква куриерът.",
      "Еконт или Спиди — до офис, автомат или адрес.",
    ],
    image: "/images/discreet-box.jpg",
    alt: "Пратка на LoveZone в обикновена кутия без лого",
  },
  faq: [
    { q: "Как изглежда пратката?", a: "Изпращаме в обикновена кутия без лого и без изображения. В описанието на товарителницата пише „Настолна игра“. Данните на подателя присъстват, както изискват куриерите." },
    { q: "За кого е подходяща играта?", a: "За двойки над 18 години — независимо дали сте заедно от месец или от години." },
    { q: "Мога ли да платя при получаване?", a: "Да, предлагаме наложен платеж. Можете да платите и онлайн с карта." },
    { q: "Мога ли да върна играта?", a: "Да, имате право на отказ в 14-дневен срок. Подробностите са в страницата „Връщане и замяна“." },
  ],
  finalCta: { eyebrow: "Готови ли сте?", title: "Следващата ви среща", accent: "започва тук", note: "Плащане при получаване или с карта" },
};
