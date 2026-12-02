import { ensureKeys } from "@/lib/integrations/keys";
import "server-only";
import type { CarrierCode } from "@/lib/types";
import { hasDb, sql } from "@/lib/db/client";
import { econt } from "./econt";
import { speedy } from "./speedy";
import type { CourierAdapter, CourierOffice } from "./types";

export const couriers: Record<CarrierCode, CourierAdapter> = { econt, speedy };
export const carrierName = (c: CarrierCode) => couriers[c].name;

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();

// Синхронизира офисите от API в локалния кеш (бързо търсене в checkout, без твърдо кодирани списъци)
export async function syncOffices(carrier: CarrierCode) {
  await ensureKeys();
  const a = couriers[carrier];
  if (!a.configured() && !a.officesPublic) throw new Error(`${a.name}: нужен е акаунт при куриера`);
  const offices = await a.listOffices();
  if (!offices.length) throw new Error(`${a.name}: API върна празен списък`);
  const db = sql();
  await db.begin(async (tx) => {
    await tx`delete from courier_offices where carrier = ${carrier}`;
    const rows = offices.map((o) => ({
      carrier,
      code: o.code,
      name: o.name,
      city: o.city,
      postcode: o.postcode,
      address: o.address,
      kind: o.kind,
      search: norm(`${o.city} ${o.name} ${o.address ?? ""} ${o.code}`),
    }));
    for (let i = 0; i < rows.length; i += 500) await tx`insert into courier_offices ${tx(rows.slice(i, i + 500))}`;
  });
  return offices.length;
}

export async function searchOffices(carrier: CarrierCode, q: string): Promise<{ available: boolean; offices: CourierOffice[] }> {
  if (!hasDb()) return { available: false, offices: [] };
  const [{ n }] = await sql()`select count(*)::int as n from courier_offices where carrier = ${carrier}`;
  if (!n) return { available: false, offices: [] };
  const terms = norm(q).split(" ").filter(Boolean).slice(0, 4);
  if (!terms.length) return { available: true, offices: [] };
  const db = sql();
  const cond = terms.map((t) => db`search like ${"%" + t + "%"}`).reduce((a, b) => db`${a} and ${b}`);
  const rows = await db`select code, name, city, postcode, address, kind from courier_offices
    where carrier = ${carrier} and ${cond} order by (city ilike ${terms[0] + "%"}) desc, city, name limit 20`;
  return { available: true, offices: rows as unknown as CourierOffice[] };
}

export async function getOffice(carrier: CarrierCode, code: string) {
  if (!hasDb() || !code) return null;
  const [r] = await sql()`select code, name, city, postcode, address, kind from courier_offices where carrier = ${carrier} and code = ${code}`;
  return (r as unknown as CourierOffice) ?? null;
}

// Обновява офисите веднъж седмично (вика се от дневния cron). Грешките не спират останалото.
export async function refreshOfficesIfStale(days = 7) {
  const out: Record<string, number | string> = {};
  for (const c of Object.keys(couriers) as CarrierCode[]) {
    const a = couriers[c];
    if (!a.configured() && !a.officesPublic) continue;
    const [r] = await sql()`select max(updated_at) as at from courier_offices where carrier = ${c}`;
    const at = r?.at ? new Date(r.at as string).getTime() : 0;
    if (Date.now() - at < days * 86_400_000) continue;
    try {
      out[c] = await syncOffices(c);
    } catch (e) {
      out[c] = (e as Error).message;
      await sql()`insert into integration_errors (integration, operation, message) values (${c}, 'syncOffices', ${(e as Error).message})`.catch(() => {});
    }
  }
  return out;
}
