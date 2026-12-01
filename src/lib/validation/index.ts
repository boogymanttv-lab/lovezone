import { z } from "zod";
import { normalizePhone } from "./phone";

const trimmed = (min: number, max: number, msg: string) => z.string().trim().min(min, msg).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional().default("");

const attribution = z
  .object({
    utm_source: z.string().max(100).optional(),
    utm_medium: z.string().max(100).optional(),
    utm_campaign: z.string().max(150).optional(),
    utm_content: z.string().max(150).optional(),
    utm_term: z.string().max(150).optional(),
    gclid: z.string().max(200).optional(),
    gbraid: z.string().max(200).optional(),
    wbraid: z.string().max(200).optional(),
    fbclid: z.string().max(200).optional(),
    ga_client_id: z.string().regex(/^\d{3,12}\.\d{8,12}$/).optional(),
    referrer: z.string().max(300).optional(),
    landing: z.string().max(300).optional(),
  })
  .optional();

export const orderSchema = z
  .object({
    idempotencyKey: z.string().uuid("Невалидна заявка"),
    firstName: trimmed(2, 60, "Въведете име"),
    lastName: trimmed(2, 60, "Въведете фамилия"),
    phone: z
      .string()
      .trim()
      .transform((v, ctx) => {
        const n = normalizePhone(v);
        if (!n) {
          ctx.addIssue({ code: "custom", message: "Въведете валиден български телефон, напр. 0888 123 456" });
          return z.NEVER;
        }
        return n;
      }),
    email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Невалиден имейл").max(160)]).optional().default(""),
    carrier: z.enum(["econt", "speedy"]),
    deliveryType: z.enum(["office", "address"]),
    officeCode: optionalText(40),
    officeName: optionalText(200),
    city: trimmed(2, 80, "Въведете населено място"),
    postcode: z.string().trim().regex(/^(\d{4})?$/, "Пощенският код е 4 цифри").optional().default(""),
    address: optionalText(200),
    addressNote: optionalText(200),
    payment: z.enum(["cod", "card"]),
    discountCode: optionalText(40),
    discreet: z.boolean().default(true),
    notes: optionalText(500),
    terms: z.literal(true, { message: "Необходимо е да приемете Общите условия" }),
    adult: z.literal(true, { message: "Продуктът е само за лица над 18 г." }),
    marketing: z.boolean().default(false),
    lines: z
      .array(z.object({ code: z.string().min(1).max(40), qty: z.number().int().min(1).max(10) }))
      .min(1, "Количката е празна")
      .max(10),
    website: z.string().max(0).optional().default(""), // honeypot
    attribution,
    consent: z.object({ analytics: z.boolean(), marketing: z.boolean() }).optional().default({ analytics: false, marketing: false }),
    fbp: z.string().max(200).optional(),
    fbc: z.string().max(300).optional(),
  })
  .superRefine((d, ctx) => {
    if (d.deliveryType === "office" && d.officeName.length < 2)
      ctx.addIssue({ code: "custom", path: ["officeName"], message: "Изберете офис или автомат" });
    if (d.deliveryType === "address" && d.address.length < 5)
      ctx.addIssue({ code: "custom", path: ["address"], message: "Въведете улица и номер" });
    if (d.payment === "card" && !d.email)
      ctx.addIssue({ code: "custom", path: ["email"], message: "За плащане с карта е нужен имейл" });
  });

export type OrderInput = z.input<typeof orderSchema>;
export type OrderData = z.output<typeof orderSchema>;

export const contactSchema = z.object({
  type: z.enum(["contact", "return"]),
  name: trimmed(2, 120, "Въведете име"),
  email: z.string().trim().toLowerCase().email("Невалиден имейл").max(160),
  phone: optionalText(30),
  order: optionalText(30),
  reason: optionalText(80),
  message: trimmed(5, 3000, "Напишете съобщение"),
  website: z.string().max(0).optional().default(""),
});

export const trackSchema = z.object({
  order: z.string().trim().max(30).optional().default(""),
  token: z.string().trim().max(80).optional().default(""),
  contact: trimmed(5, 160, "Въведете телефон или имейл"),
});

export const consentSchema = z.object({
  consentId: z.string().uuid(),
  version: z.string().max(40),
  analytics: z.boolean(),
  marketing: z.boolean(),
});

export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of error.issues) out[i.path.join(".") || "_"] ??= i.message;
  return out;
}
