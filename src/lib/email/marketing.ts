
import { formatMoney } from "@/lib/money";
import { siteUrl } from "@/lib/seo/site-url";
import type { EmailCtx } from "./templates";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const unsubscribeUrl = (token: string) => `${siteUrl()}/otpisvane?t=${token}`;

// Дискретно: без нищо интимно в темата, в стил на останалите писма
function shell(ctx: EmailCtx, title: string, body: string, unsub?: string) {
  return `<!doctype html><html lang="bg"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#FAF8F5;font-family:Arial,Helvetica,sans-serif;color:#1A1817">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
  <div style="font-family:Georgia,serif;font-size:28px;color:#D6173F">Love<i style="color:#1A1817">Zone</i></div>
  <div style="height:2px;background:linear-gradient(90deg,#E5163F,#FF4D8D);margin:16px 0 24px"></div>
  <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;line-height:1.25;margin:0 0 12px">${title}</h1>
  ${body}
  <p style="font-size:12px;color:#7C756F;margin-top:36px;line-height:1.6">${esc(ctx.companyLine)}${ctx.contactLine ? `<br>${esc(ctx.contactLine)}` : ""}
  ${unsub ? `<br><a href="${unsub}" style="color:#7C756F">Отписване от имейлите</a>` : ""}</p>
</div></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${href}" style="display:inline-block;background:#D6173F;color:#fff;padding:14px 28px;text-decoration:none;border-radius:999px;font-size:14px;font-weight:bold">${label}</a></p>`;

export const subscribeConfirmEmail = (ctx: EmailCtx, confirmUrl: string) => ({
  subject: "Потвърдете имейла си",
  html: shell(
    ctx,
    "Остава една крачка",
    `<p style="font-size:15px;line-height:1.7;color:#4A4542">Получихме заявка за абонамент от този адрес. Натиснете бутона, за да я потвърдите — след това ви изпращаме личния ви код за отстъпка.</p>
     ${button(confirmUrl, "Потвърждавам абонамента")}
     <p style="font-size:13px;line-height:1.6;color:#7C756F">Ако не сте го искали вие, просто игнорирайте това писмо — няма да получавате нищо.</p>`,
  ),
});

export const subscribeWelcomeEmail = (ctx: EmailCtx, o: { code: string; percent: number; endsAt: Date; unsubscribeUrl: string }) => ({
  subject: `Вашият личен код: −${o.percent}%`,
  html: shell(
    ctx,
    "Добре дошли в LoveZone",
    `<p style="font-size:15px;line-height:1.7;color:#4A4542">Абонаментът е потвърден. Ето личния ви код за <b>−${o.percent}%</b> от първата поръчка:</p>
     <p style="margin:20px 0;padding:18px;border:2px dashed #E5163F;text-align:center;font-size:26px;letter-spacing:4px;font-weight:bold;color:#D6173F">${esc(o.code)}</p>
     <p style="font-size:14px;line-height:1.7;color:#4A4542">Кодът е еднократен и важи до <b>${o.endsAt.toLocaleDateString("bg-BG", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Sofia" })}</b>. Въведете го в количката при поръчка.</p>
     ${button(siteUrl() + "/#produkt", "Към играта")}
     <p style="font-size:14px;line-height:1.7;color:#4A4542">Веднъж седмично ще ви пишем с по един въпрос или идея за вечер. Без спам.</p>`,
    o.unsubscribeUrl,
  ),
});

// Общо маркетингово писмо (за кампании и седмичния имейл) — винаги с връзка за отписване
export const marketingEmail = (ctx: EmailCtx, o: { subject: string; title: string; bodyHtml: string; cta?: { href: string; label: string }; unsubscribeUrl: string }) => ({
  subject: o.subject,
  html: shell(ctx, esc(o.title), `${o.bodyHtml}${o.cta ? button(o.cta.href, esc(o.cta.label)) : ""}`, o.unsubscribeUrl),
});



type CartItem = { title: string; qty: number; lineMinor: number };

// Напомняне за изоставена количка. Без фалшив недостиг: кодът в 3-то писмо е истински и има реален срок.
export const cartReminderEmail = (
  ctx: EmailCtx,
  o: { step: 1 | 2 | 3; items: CartItem[]; totalMinor: number; recoverUrl: string; optoutUrl: string; code?: { value: string; percent: number; endsAt: Date } | null },
) => {
  const copy = {
    1: { subject: "Количката ви още ви чака", title: "Оставихте нещо в количката", lead: "Всичко е запазено — можете да довършите поръчката с няколко клика." },
    2: { subject: "Имате въпроси? Тук сме", title: "Вашата вечер е почти готова", lead: "Ако нещо ви спря — цена, доставка или въпрос — отговорете на това писмо и ще ви помогнем. Плащането е при получаване, а опаковката е неутрална." },
    3: { subject: o.code ? `Малък жест: −${o.code.percent}% за вашата поръчка` : "Последно напомняне за количката", title: "Последно напомняне", lead: o.code ? "Запазихме количката ви и ви оставяме личен код за отстъпка." : "Количката ви още е запазена." },
  }[o.step];
  const rows = o.items.map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #E8E0D4">${esc(i.title)} × ${i.qty}</td><td style="padding:8px 0;border-bottom:1px solid #E8E0D4;text-align:right">${formatMoney(i.lineMinor)}</td></tr>`).join("");
  const code = o.step === 3 && o.code
    ? `<p style="margin:20px 0 6px;font-size:14px;color:#4A4542">Вашият личен код (еднократен, важи до <b>${o.code.endsAt.toLocaleDateString("bg-BG", { day: "numeric", month: "long", timeZone: "Europe/Sofia" })}</b>):</p>
       <p style="margin:0 0 16px;padding:14px;border:2px dashed #E5163F;text-align:center;font-size:24px;letter-spacing:4px;font-weight:bold;color:#D6173F">${esc(o.code.value)}</p>`
    : "";
  return {
    subject: copy.subject,
    html: shell(
      ctx,
      copy.title,
      `<p style="font-size:15px;line-height:1.7;color:#4A4542">${copy.lead}</p>
       <table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:12px">${rows}
         <tr><td style="padding:10px 0;font-weight:bold">Общо</td><td style="padding:10px 0;text-align:right;font-weight:bold">${formatMoney(o.totalMinor)}</td></tr></table>
       ${code}${button(o.recoverUrl, "Довърши поръчката")}
       <p style="font-size:12px;line-height:1.6;color:#7C756F">Получавате това писмо, защото сте поискали напомняне при поръчка.</p>`,
      o.optoutUrl,
    ),
  };
};

// Покана за отзив след доставка — един бутон към страница с форма
export const reviewRequestEmail = (ctx: EmailCtx, o: { firstName: string; reviewUrl: string; optoutUrl: string }) => ({
  subject: "Как мина вечерта? Споделете мнението си",
  html: shell(
    ctx,
    `${esc(o.firstName)}, как беше?`,
    `<p style="font-size:15px;line-height:1.7;color:#4A4542">Надяваме се, че LoveZone ви е подарила хубава вечер. Ще ни помогне много, ако споделите честно мнение — отнема по-малко от минута.</p>
     <p style="font-size:14px;line-height:1.7;color:#4A4542">Публикуваме отзива само с вашето разрешение и можете да изберете как да се подпишете (например само с малко име).</p>
     ${button(o.reviewUrl, "Напишете отзив")}`,
    o.optoutUrl,
  ),
});

// Вход в акаунта — служебно писмо (не е маркетингово)
export const accountLoginEmail = (ctx: EmailCtx, loginUrl: string) => ({
  subject: "Вашият вход в LoveZone",
  html: shell(
    ctx,
    "Вход в акаунта",
    `<p style="font-size:15px;line-height:1.7;color:#4A4542">Натиснете бутона, за да влезете. Линкът важи 20 минути и може да се използва само веднъж.</p>
     ${button(loginUrl, "Вход в акаунта")}
     <p style="font-size:13px;line-height:1.6;color:#7C756F">Ако не сте го поискали вие, просто игнорирайте това писмо — никой няма достъп без този линк.</p>`,
  ),
});
