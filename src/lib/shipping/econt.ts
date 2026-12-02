import "server-only";
import type { CourierAdapter } from "./types";

// Еконт е-Еконт API. Документация: https://ee.econt.com/services/ (demo: https://demo.econt.com/ee/services/)
// ВАЖНО: проверете полетата в demo средата с вашия акаунт преди production.
const base = () => (process.env.ECONT_API_BASE_URL || "https://ee.econt.com/services/").replace(/\/?$/, "/");

async function call<T>(path: string, body: unknown, publicCall = false): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (!publicCall && process.env.ECONT_USERNAME && process.env.ECONT_PASSWORD)
    headers.Authorization = `Basic ${Buffer.from(`${process.env.ECONT_USERNAME}:${process.env.ECONT_PASSWORD}`).toString("base64")}`;
  const r = await fetch(base() + path, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45000),
  });
  const j = (await r.json().catch(() => ({}))) as T & { message?: string; type?: string };
  if (!r.ok || (j as { type?: string }).type === "ExInvalidParam") throw new Error(`Еконт: ${j.message ?? r.status}`);
  return j;
}

type EcontOffice = { code: string; name: string; isAPS?: boolean; address?: { city?: { name?: string; postCode?: string }; fullAddress?: string } };

export const econt: CourierAdapter = {
  code: "econt",
  name: "Еконт",
  configured: () => Boolean(process.env.ECONT_USERNAME && process.env.ECONT_PASSWORD),
  officesPublic: true,

  async listOffices() {
    const j = await call<{ offices: EcontOffice[] }>("Nomenclatures/NomenclaturesService.getOffices.json", { countryCode: "BGR" }, true);
    return (j.offices ?? []).map((o) => ({
      code: String(o.code),
      name: o.name,
      city: o.address?.city?.name ?? "",
      postcode: o.address?.city?.postCode ?? null,
      address: o.address?.fullAddress ?? null,
      kind: o.isAPS ? "apm" : "office",
    }));
  },

  async createWaybill(r) {
    const s = r.sender;
    const label: Record<string, unknown> = {
      senderClient: { name: s.name, phones: [s.phone] },
      receiverClient: { name: r.receiver.name, phones: [r.receiver.phone] },
      packCount: 1,
      shipmentType: "PACK",
      weight: r.weightKg,
      shipmentDescription: r.declaredDescription,
      holidayDeliveryDay: "workday",
    };
    if (s.officeCode) label.senderOfficeCode = s.officeCode;
    else label.senderAddress = { city: { country: { code3: "BGR" }, name: s.city, postCode: s.postcode }, fullAddress: s.address };
    if (r.deliveryType === "office") label.receiverOfficeCode = r.officeCode;
    else label.receiverAddress = { city: { country: { code3: "BGR" }, name: r.city, postCode: r.postcode }, fullAddress: r.address };
    if (r.codMinor > 0) label.services = { cdAmount: r.codMinor / 100, cdType: "get", cdCurrency: "EUR" };
    const j = await call<{ label: { shipmentNumber: string; pdfURL?: string; totalPrice?: number } }>("Shipments/LabelService.createLabel.json", { label, mode: "create" });
    return {
      waybill: String(j.label.shipmentNumber),
      trackingUrl: econt.trackingUrl(String(j.label.shipmentNumber)),
      labelUrl: j.label.pdfURL ?? null,
      costMinor: typeof j.label.totalPrice === "number" ? Math.round(j.label.totalPrice * 100) : null,
    };
  },

  async deliveredAmong(waybills) {
    const j = await call<{ shipmentStatuses?: { status?: { shipmentNumber?: string; deliveryTime?: string | null } }[] }>(
      "Shipments/ShipmentService.getShipmentStatuses.json",
      { shipmentNumbers: waybills },
    );
    return (j.shipmentStatuses ?? []).filter((s) => s.status?.deliveryTime).map((s) => String(s.status!.shipmentNumber));
  },

  trackingUrl: (n) => `https://www.econt.com/services/track-shipment/${encodeURIComponent(n)}`,
};
