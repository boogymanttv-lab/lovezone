import { NextResponse } from "next/server";
import { runGa4Backup } from "@/lib/analytics/ga4";
import { pollDeliveries } from "@/lib/shipping/poll";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Vercel Cron (vercel.json) извиква този адрес с Authorization: Bearer CRON_SECRET.
// Прави две неща: проверява доставките при куриерите и изпраща резервните GA4 покупки.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const [deliveries, ga4] = await Promise.all([pollDeliveries(), runGa4Backup().catch(() => ({ checked: 0, sent: 0 }))]);
  return NextResponse.json({ ...deliveries, ga4 });
}
