"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { addAddress, currentAccount, deleteAccount, logout, removeAddress, saveProfile, subscriptionStatus } from "@/lib/account";
import { subscribe, unsubscribe } from "@/lib/marketing/subscribers";
import { clientIp } from "@/lib/security/request";

const done = (msg: string, err = false): never => redirect(`/akaunt?${err ? "err" : "ok"}=${encodeURIComponent(msg)}`);
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function need() {
  const a = await currentAccount();
  if (!a) redirect("/akaunt/vhod");
  return a;
}

export async function saveProfileAction(f: FormData) {
  const a = await need();
  await saveProfile(a.id, { firstName: s(f, "firstName"), lastName: s(f, "lastName"), phone: s(f, "phone") });
  done("Данните са запазени");
}

export async function addAddressAction(f: FormData) {
  const a = await need();
  const type = s(f, "deliveryType") === "address" ? "address" : "office";
  const ok = await addAddress(a.id, {
    carrier: s(f, "carrier") === "speedy" ? "speedy" : "econt", deliveryType: type, officeCode: "",
    officeName: type === "office" ? s(f, "officeName") : "", city: s(f, "city"), postcode: s(f, "postcode"),
    address: type === "address" ? s(f, "address") : "", addressNote: s(f, "addressNote"),
  });
  if (!ok) done("Попълнете адреса (или достигнахте лимита от 10 адреса)", true);
  done("Адресът е запазен");
}

export async function removeAddressAction(f: FormData) {
  const a = await need();
  await removeAddress(a.id, s(f, "id"));
  done("Адресът е изтрит");
}

export async function subscriptionAction(f: FormData) {
  const a = await need();
  const st = await subscriptionStatus(a.email);
  if (s(f, "do") === "off") {
    if (st.unsubToken) await unsubscribe(st.unsubToken);
    done("Отписахме ви от имейлите с идеи и оферти");
  }
  const r = await subscribe(a.email, "account", clientIp(await headers()));
  if (!r.ok) done(r.error, true);
  done("Изпратихме писмо за потвърждение на абонамента");
}

export async function logoutAction() {
  await logout();
  redirect("/");
}

export async function deleteAccountAction(f: FormData) {
  const a = await need();
  if (s(f, "confirm") !== "on") done("Отбележете потвърждението, за да изтриете акаунта", true);
  await deleteAccount(a);
  redirect("/");
}
