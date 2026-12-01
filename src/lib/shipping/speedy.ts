import "server-only";
import type { CourierAdapter } from "./types";

// Speedy REST API v1. Документация: https://api.speedy.bg/web-api.html
// ВАЖНО: serviceId и полетата зависят от договора ви — проверете с тестов акаунт.
const base = () => (process.env.SPEEDY_API_BASE_URL || "https://api.speedy.bg/v1/").replace(/\/?$/, "/");
const creds = () => ({ userName: process.env.SPEEDY_USERNAME, password: process.env.SPEEDY_PASSWORD, language: "BG" });

async function call<T>(path: string, body: Record<string, unknown>, raw = false): Promise<T> {
  const r = await fetch(base() + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...creds(), ...body }),
    signal: AbortSignal.timeout(20000),
  });
  if (raw) {
    if (!r.ok) throw new Error(`Спиди: HTTP ${r.status}`);
    return (await r.arrayBuffer()) as T;
  }
  const j = (await r.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!r.ok || j.error) throw new Error(`Спиди: ${j.error?.message ?? r.status}`);
  return j;
}

type SpeedyOffice = { id: number; name: string; type?: string; address?: { siteName?: string; postCode?: string; fullAddressString?: string } };

export const speedy: CourierAdapter = {
  code: "speedy",
  name: "Спиди",
  configured: () => Boolean(process.env.SPEEDY_USERNAME && process.env.SPEEDY_PASSWORD),

  async listOffices() {
    const j = await call<{ offices: SpeedyOffice[] }>("location/office", { countryId: 100 });
    return (j.offices ?? []).map((o) => ({
      code: String(o.id),
      name: o.name,
      city: o.address?.siteName ?? "",
      postcode: o.address?.postCode ?? null,
      address: o.address?.fullAddressString ?? null,
      kind: o.type === "APT" ? "apm" : "office",
    }));
  },

  async createWaybill(r) {
    const s = r.sender;
    const recipient: Record<string, unknown> = { phone1: { number: r.receiver.phone }, clientName: r.receiver.name, privatePerson: true };
    if (r.deliveryType === "office") recipient.pickupOfficeId = Number(r.officeCode);
    else recipient.address = { countryId: 100, siteName: r.city, postCode: r.postcode, addressNote: r.address };
    const sender: Record<string, unknown> = { phone1: { number: s.phone }, contactName: s.name };
    if (s.officeCode) sender.dropoffOfficeId = Number(s.officeCode);
    const service: Record<string, unknown> = { serviceId: Number(process.env.SPEEDY_SERVICE_ID || 505), autoAdjustPickupDate: true };
    if (r.codMinor > 0) service.additionalServices = { cod: { amount: r.codMinor / 100, currencyCode: "EUR", processingType: "CASH" } };
    const j = await call<{ id: string; price?: { total?: number } }>("shipment", {
      sender,
      recipient,
      service,
      content: { parcelsCount: 1, totalWeight: r.weightKg, contents: r.declaredDescription, package: "BOX" },
      payment: { courierServicePayer: "SENDER" },
      ref1: r.orderNumber,
    });
    return {
      waybill: String(j.id),
      trackingUrl: speedy.trackingUrl(String(j.id)),
      labelUrl: null, // етикетът се изтегля през /api/admin/shipments/[id]/label
      costMinor: typeof j.price?.total === "number" ? Math.round(j.price.total * 100) : null,
    };
  },

  async deliveredAmong(waybills) {
    const j = await call<{ parcels?: { parcelId?: string; operations?: { operationCode?: number }[] }[] }>("track", {
      parcels: waybills.map((id) => ({ id })),
    });
    // operationCode -14 = „Доставена“ според документацията на Speedy
    return (j.parcels ?? []).filter((p) => p.operations?.some((o) => o.operationCode === -14)).map((p) => String(p.parcelId));
  },

  async label(waybill) {
    const body = await call<ArrayBuffer>("print", { parcels: [{ parcel: { id: waybill } }], paperSize: "A6" }, true);
    return { contentType: "application/pdf", body };
  },

  trackingUrl: (n) => `https://www.speedy.bg/bg/track-shipment?shipmentNumber=${encodeURIComponent(n)}`,
};
