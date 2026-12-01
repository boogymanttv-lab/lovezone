import { formatMoney } from "@/lib/money";
import { displayPhone } from "@/lib/validation/phone";

export type EmailOrder = {
  number: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  items: { title: string; quantity: number; lineMinor: number }[];
  subtotalMinor: number;
  discountMinor: number;
  discountCode: string | null;
  shippingMinor: number;
  codFeeMinor: number;
  totalMinor: number;
  paymentMethod: "cod" | "card";
  carrierName: string;
  deliveryLine: string;
  discreet: boolean;
  notes: string | null;
  trackUrl: string;
  nextOrderCode: string | null;
  nextOrderPercent: number;
  waybill?: string | null;
  trackingUrl?: string | null;
};

export type EmailCtx = { siteUrl: string; companyLine: string; contactLine: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(ctx: EmailCtx, title: string, body: string) {
  return `<!doctype html><html lang="bg"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#FAF8F5;font-family:Arial,Helvetica,sans-serif;color:#1A1817">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
  <div style="font-family:Georgia,serif;font-size:28px;color:#7A1C32">Love<i style="color:#1A1817">Zone</i></div>
  <div style="height:1px;background:#C5A065;margin:16px 0 24px"></div>
  <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;line-height:1.25;margin:0 0 12px">${title}</h1>
  ${body}
  <p style="font-size:12px;color:#7C756F;margin-top:36px;line-height:1.6">${esc(ctx.companyLine)}<br>${esc(ctx.contactLine)}</p>
</div></body></html>`;
}

function summary(o: EmailOrder) {
  const row = (l: string, v: string, bold = false) =>
    `<tr><td style="padding:5px 0;color:${bold ? "#1A1817" : "#7C756F"};${bold ? "font-weight:bold" : ""}">${l}</td><td style="padding:5px 0;text-align:right;${bold ? "font-weight:bold" : ""}">${v}</td></tr>`;
  const items = o.items
    .map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #E8E0D4">${esc(i.title)} × ${i.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #E8E0D4;text-align:right">${formatMoney(i.lineMinor)}</td></tr>`)
    .join("");
  return `<table style="width:100%;border-collapse:collapse;font-size:14px">${items}
    ${row("Междинна сума", formatMoney(o.subtotalMinor))}
    ${o.discountMinor ? row(`Отстъпка ${esc(o.discountCode ?? "")}`, "−" + formatMoney(o.discountMinor)) : ""}
    ${row("Доставка", o.shippingMinor ? formatMoney(o.shippingMinor) : "Безплатна")}
    ${o.codFeeMinor ? row("Такса наложен платеж", formatMoney(o.codFeeMinor)) : ""}
    ${row("Общо (с ДДС)", formatMoney(o.totalMinor), true)}
  </table>
  <p style="font-size:14px;line-height:1.7;color:#4A4542;margin-top:20px">
    <b>Плащане:</b> ${o.paymentMethod === "cod" ? "Наложен платеж при получаване" : "Банкова карта"}<br>
    <b>Доставка:</b> ${esc(o.carrierName)} — ${esc(o.deliveryLine)}<br>
    <b>Опаковка:</b> ${o.discreet ? "Неутрална, без лого" : "Стандартна"}
  </p>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${href}" style="display:inline-block;background:#7A1C32;color:#fff;padding:13px 24px;text-decoration:none;border-radius:3px;font-size:14px">${label}</a></p>`;

export const templates = {
  order_received: (o: EmailOrder, ctx: EmailCtx) => ({
    subject: `Поръчка ${o.number} е приета`,
    html: layout(
      ctx,
      `Благодарим ви, ${esc(o.firstName)}!`,
      `<p style="color:#4A4542;line-height:1.6">Получихме поръчка <b>${o.number}</b>. ${
        o.paymentMethod === "card" ? "Ще ви изпратим потвърждение веднага щом плащането бъде потвърдено." : "Ще ви уведомим, когато пратката бъде предадена на куриера."
      }</p>${summary(o)}${button(o.trackUrl, "Проследи поръчката")}${
        o.nextOrderCode
          ? `<p style="font-size:14px;color:#4A4542">Код за −${o.nextOrderPercent}% при следваща поръчка: <b style="color:#7A1C32;letter-spacing:1px">${o.nextOrderCode}</b></p>`
          : ""
      }<p style="font-size:12px;color:#7C756F">Това писмо е потвърждение на договора на траен носител. Общите условия са достъпни на ${ctx.siteUrl}/obshti-usloviya.</p>`,
    ),
  }),
  payment_success: (o: EmailOrder, ctx: EmailCtx) => ({
    subject: `Плащането за поръчка ${o.number} е потвърдено`,
    html: layout(ctx, "Плащането е потвърдено", `<p style="color:#4A4542;line-height:1.6">Получихме плащането за поръчка <b>${o.number}</b>.</p>${summary(o)}${button(o.trackUrl, "Проследи поръчката")}`),
  }),
  shipped: (o: EmailOrder, ctx: EmailCtx) => ({
    subject: `Поръчка ${o.number} е на път`,
    html: layout(
      ctx,
      "Пратката ви е на път",
      `<p style="color:#4A4542;line-height:1.6">Поръчка <b>${o.number}</b> е предадена на ${esc(o.carrierName)}.${o.waybill ? ` Номер на товарителница: <b>${esc(o.waybill)}</b>.` : ""}</p>${
        o.trackingUrl ? button(o.trackingUrl, "Проследи при куриера") : button(o.trackUrl, "Проследи поръчката")
      }`,
    ),
  }),
  delivered: (o: EmailOrder, ctx: EmailCtx) => ({
    subject: `Поръчка ${o.number} е доставена`,
    html: layout(
      ctx,
      "Надяваме се вечерта да е била специална",
      `<p style="color:#4A4542;line-height:1.6">Поръчка <b>${o.number}</b> е доставена. Ако желаете, отговорете на този имейл с няколко думи за играта — ще ги публикуваме само с ваше изрично разрешение.</p>`,
    ),
  }),
  cancelled: (o: EmailOrder, ctx: EmailCtx) => ({
    subject: `Поръчка ${o.number} е отказана`,
    html: layout(ctx, "Поръчката е отказана", `<p style="color:#4A4542;line-height:1.6">Поръчка <b>${o.number}</b> беше отказана. Ако не сте поискали това, свържете се с нас.</p>`),
  }),
  refund: (o: EmailOrder, ctx: EmailCtx) => ({
    subject: `Възстановяване на сума по поръчка ${o.number}`,
    html: layout(ctx, "Възстановяване на сума", `<p style="color:#4A4542;line-height:1.6">Регистрирахме възстановяване на сума по поръчка <b>${o.number}</b>. Средствата обикновено постъпват до 5–10 работни дни според банката.</p>`),
  }),
  admin_new_order: (o: EmailOrder, ctx: EmailCtx) => ({
    subject: `Нова поръчка ${o.number} — ${formatMoney(o.totalMinor)}`,
    html: layout(
      ctx,
      `Нова поръчка ${o.number}`,
      `${summary(o)}<p style="font-size:14px;line-height:1.7;color:#4A4542"><b>Клиент:</b> ${esc(o.firstName)} ${esc(o.lastName)}, ${displayPhone(o.phone)}${o.email ? ", " + esc(o.email) : ""}${
        o.notes ? `<br><b>Бележка:</b> ${esc(o.notes)}` : ""
      }</p>${button(`${ctx.siteUrl}/admin/orders`, "Отвори в админ панела")}`,
    ),
  }),
};

export type TemplateName = keyof typeof templates;

export const adminAlert = (ctx: EmailCtx, subject: string, message: string) => ({
  subject: `[LoveZone] ${subject}`,
  html: layout(ctx, subject, `<p style="color:#4A4542;line-height:1.6;white-space:pre-wrap">${esc(message)}</p>`),
});

export const plainMessage = (ctx: EmailCtx, title: string, fields: Record<string, string>) =>
  layout(ctx, esc(title), Object.entries(fields).map(([k, v]) => `<p style="font-size:14px"><b>${esc(k)}:</b><br>${esc(v).replace(/\n/g, "<br>")}</p>`).join(""));
