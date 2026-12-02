import { NextResponse } from "next/server";
import { runGa4Backup } from "@/lib/analytics/ga4";
import { pollDeliveries } from "@/lib/shipping/poll";
import { refreshOfficesIfStale } from "@/lib/shipping";
import { runScheduledCampaigns } from "@/lib/marketing/campaigns";
import { processQueue } from "@/lib/email/queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Vercel Cron (vercel.json) извиква този адрес с Authorization: Bearer CRON_SECRET.
// Проверява доставките, изпраща резервните GA4 покупки и веднъж седмично обновява офисите на куриерите.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const [deliveries, ga4] = await Promise.all([pollDeliveries(), runGa4Backup().catch(() => ({ checked: 0, sent: 0 }))]);
  const offices = await refreshOfficesIfStale().catch((e) => ({ error: (e as Error).message }));
  await runScheduledCampaigns().catch((e) => console.error("[campaigns]", (e as Error).message));
  const emails = await processQueue().catch((e) => ({ error: (e as Error).message }));
  return NextResponse.json({ ...deliveries, ga4, offices, emails });
}
