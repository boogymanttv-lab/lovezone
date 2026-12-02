import { NextResponse } from "next/server";
import { sql } from "@/lib/db/client";
import { adminFromRequest, auditLog } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { ensureMarketingTables } from "@/lib/marketing/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

// CSV със списъка на абонатите (по подразбиране само активните)
export async function GET(req: Request) {
  const u = await adminFromRequest();
  if (!u || !can(u.role, "marketing.manage")) return NextResponse.json({ error: "Нямате достъп" }, { status: 403 });
  await ensureMarketingTables();
  const s = new URL(req.url).searchParams.get("s") ?? "active";
  const status = ["active", "pending", "unsubscribed"].includes(s) ? s : "active";
  const rows = await sql()`select email, status, source, confirmed_at, created_at from subscribers where status = ${status} order by created_at`;
  await auditLog(u, "subscriber.export", "subscriber", null, null, { status, count: rows.length });
  const csv = ["email,status,source,confirmed_at,created_at", ...rows.map((r) => [r.email, r.status, r.source, r.confirmed_at, r.created_at].map(cell).join(","))].join("\n");
  return new NextResponse("﻿" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="subscribers-${status}.csv"`, "Cache-Control": "no-store" } });
}
