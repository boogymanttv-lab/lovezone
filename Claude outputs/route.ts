import { NextResponse } from "next/server";
import { hasDb, sql, withTimeout } from "@/lib/db/client";

export const dynamic = "force-dynamic";

// Проверка на връзката с базата (без тайни данни в отговора)
export async function GET() {
  const started = Date.now();
  if (!hasDb()) return NextResponse.json({ db: "not_configured" }, { status: 503 });
  try {
    await withTimeout(sql()`select 1`, 6000);
    return NextResponse.json({ db: "ok", ms: Date.now() - started });
  } catch (e) {
    const code = (e as { code?: string }).code ?? "error";
    return NextResponse.json({ db: "failed", code, ms: Date.now() - started }, { status: 503 });
  }
}
