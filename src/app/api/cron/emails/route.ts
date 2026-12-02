import { NextResponse } from "next/server";
import { runScheduledCampaigns } from "@/lib/marketing/campaigns";
import { processQueue } from "@/lib/email/queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Изпраща чакащите имейли. Извиква се от дневната задача или от външна услуга (на всеки 15 минути) с Authorization: Bearer CRON_SECRET.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const campaigns = await runScheduledCampaigns().catch((e) => ({ error: (e as Error).message }));
  return NextResponse.json({ campaigns, ...(await processQueue()) });
}
