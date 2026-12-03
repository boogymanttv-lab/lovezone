"use server";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db/client";
import { auditLog, requireAdmin } from "@/lib/auth/session";
import { back, bool, int, str } from "@/lib/admin/flash";
import { loadSettings } from "@/lib/content/store";
import { launchChecklist } from "@/lib/admin/checklist";
import { parseMoney } from "@/lib/money";
import type { Settings } from "@/lib/types";

const P = "/admin/settings";

async function save<K extends keyof Settings>(key: K, value: Settings[K], userId: { id: string; email: string }) {
  const db = sql();
  const before = (await loadSettings())[key];
  await db`insert into site_settings (key, value, updated_by) values (${key}, ${db.json(value as never)}, ${userId.id})
    on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now()`;
  await auditLog(userId, `settings.${key}`, "site_settings", key, before, value);
  revalidatePath("/", "layout");
}

export async function saveStore(f: FormData) {
  const u = await requireAdmin("settings.manage");
  const cur = (await loadSettings()).store;
  const mode = str(f, "mode") === "live" ? "live" : "preview";
  const value = {
    ...cur,
    mode,
    salesEnabled: bool(f, "salesEnabled"),
    legalReviewed: bool(f, "legalReviewed"),
    termsVersion: str(f, "termsVersion") || cur.termsVersion,
    consentVersion: str(f, "consentVersion") || cur.consentVersion,
    nextOrderPercent: Math.min(50, Math.max(0, int(f, "nextOrderPercent") || 0)),
  } as Settings["store"];
  if (mode === "live") {
    // Първо записваме флага за юридически преглед, после проверяваме готовността
    await save("store", { ...value, mode: cur.mode }, u);
    const missing = (await launchChecklist()).filter((c) => c.blocking && !c.ok);
    if (missing.length) back(P, { err: `Сайтът не може да е публичен. Липсва: ${missing.map((m) => m.label).join("; ")}` });
  }
  await save("store", value, u);
  back(P, { ok: mode === "live" && cur.mode !== "live" ? "Сайтът е публичен и индексируем." : "Запазено" });
}

export async function saveBrand(f: FormData) {
  const u = await requireAdmin("settings.manage");
  const url = (k: string) => {
    const v = str(f, k);
    if (v && !/^(\/|https:\/\/)/.test(v)) back(P, { err: "Адресът на снимката трябва да започва с / или https://" });
    return v.slice(0, 500);
  };
  const h = Math.round(Number(str(f, "logoHeight")) || 40);
  const cur = (await loadSettings()).brand;
  await save("brand", { ...cur, logoUrl: url("logoUrl"), faviconUrl: url("faviconUrl"), logoHeight: Math.min(72, Math.max(20, h)) }, u);
  back(P, { ok: "Логото е запазено" });
}

// Празнична украса — падащ сняг по магазина
export async function saveEffects(f: FormData) {
  const u = await requireAdmin("settings.manage");
  const cur = (await loadSettings()).brand;
  const snow = bool(f, "snow");
  await save("brand", { ...cur, snow }, u);
  back(P, { ok: snow ? "Снегът е включен" : "Снегът е изключен" });
}

export async function saveFooter(f: FormData) {
  const u = await requireAdmin("settings.manage");
  const url = str(f, "creditUrl");
  if (url && !/^https:\/\//.test(url)) back(P, { err: "Адресът трябва да започва с https://" });
  await save("footer", { copyright: str(f, "copyright").slice(0, 160), creditName: str(f, "creditName").slice(0, 80), creditUrl: url.slice(0, 300) }, u);
  back(P, { ok: "Долният ред на сайта е запазен" });
}

export async function saveCompany(f: FormData) {
  const u = await requireAdmin("settings.manage");
  const eik = str(f, "eik");
  if (eik && !/^\d{9}(\d{4})?$/.test(eik)) back(P, { err: "ЕИК е 9 или 13 цифри" });
  await save("company", { legalName: str(f, "legalName"), eik, vatNumber: str(f, "vatNumber"), address: str(f, "address"), manager: str(f, "manager") }, u);
  back(P, { ok: "Фирмените данни са запазени" });
}

export async function saveContact(f: FormData) {
  const u = await requireAdmin("settings.manage");
  const url = (k: string) => {
    const v = str(f, k);
    if (v && !/^https:\/\//.test(v)) back(P, { err: "Социалните профили трябва да започват с https://" });
    return v;
  };
  await save("contact", {
    phone: str(f, "phone"),
    email: str(f, "email"),
    viber: str(f, "viber"),
    workingHours: str(f, "workingHours"),
    social: { instagram: url("instagram"), facebook: url("facebook"), tiktok: url("tiktok") },
  }, u);
  back(P, { ok: "Контактите са запазени" });
}

export async function saveShipping(f: FormData) {
  const u = await requireAdmin("settings.manage");
  const m = (k: string): number => {
    const n = parseMoney(str(f, k) || "0");
    if (n === null) back(P, { err: `Невалидна сума: ${k}` });
    return n!;
  };
  const optional = (k: string): number | null => (str(f, k) ? m(k) : null);
  const value: Settings["shipping"] = {
    freeOverMinor: optional("freeOver"),
    codFeeMinor: m("codFee"),
    handlingText: str(f, "handlingText"),
    transitText: str(f, "transitText"),
    confirmed: bool(f, "confirmed"),
    autoCreateWaybill: bool(f, "autoCreateWaybill"),
    parcelWeightKg: Math.max(0.1, Number(str(f, "weight").replace(",", ".")) || 0.6),
    sender: { name: str(f, "sName"), phone: str(f, "sPhone"), city: str(f, "sCity"), postcode: str(f, "sPostcode"), officeCode: str(f, "sOffice"), address: str(f, "sAddress") },
    carriers: {
      econt: { enabled: bool(f, "econtOn"), officeMinor: m("econtOffice"), addressMinor: m("econtAddress") },
      speedy: { enabled: bool(f, "speedyOn"), officeMinor: m("speedyOffice"), addressMinor: m("speedyAddress") },
    },
  };
  if (!value.carriers.econt.enabled && !value.carriers.speedy.enabled) back(P, { err: "Поне един куриер трябва да е активен" });
  await save("shipping", value, u);
  back(P, { ok: "Настройките за доставка са запазени" });
}
