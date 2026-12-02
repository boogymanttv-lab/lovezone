import type { CarrierCode, DeliveryType, ShippingSettings } from "@/lib/types";

export type CourierOffice = { code: string; name: string; city: string; postcode: string | null; address: string | null; kind: "office" | "apm" };

export type WaybillRequest = {
  orderNumber: string;
  receiver: { name: string; phone: string };
  deliveryType: DeliveryType;
  officeCode: string | null;
  city: string;
  postcode: string | null;
  address: string | null;
  codMinor: number; // 0 = без наложен платеж
  declaredDescription: string;
  sender: ShippingSettings["sender"];
  weightKg: number;
};

export type WaybillResult = { waybill: string; trackingUrl: string; labelUrl: string | null; costMinor: number | null };

export interface CourierAdapter {
  code: CarrierCode;
  name: string;
  configured(): boolean;
  // true = списъкът с офиси е публичен и се тегли без акаунт
  officesPublic?: boolean;
  listOffices(): Promise<CourierOffice[]>;
  createWaybill(r: WaybillRequest): Promise<WaybillResult>;
  // Връща номерата на товарителниците, които куриерът отчита като доставени
  deliveredAmong?(waybills: string[]): Promise<string[]>;
  label?(waybill: string): Promise<{ contentType: string; body: ArrayBuffer }>;
  trackingUrl(waybill: string): string;
}
