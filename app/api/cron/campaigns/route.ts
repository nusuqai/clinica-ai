import { NextRequest, NextResponse } from "next/server";
import { runCampaignTick } from "@/server/services/campaigns/sender";

export const runtime = "nodejs";
// A tick sends at most one message per number, in parallel.
export const maxDuration = 120;
export const dynamic = "force-dynamic";

/**
 * Campaign sender tick (docs/bulk-messages.md §7.3). Supabase pg_cron POSTs
 * here every 10s (prisma/sql/campaigns-pgcron.sql) only while a number is due
 * or a scheduled campaign's time has come. Gated by the CRON_SECRET bearer.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("[campaigns] CRON_SECRET is not set — refusing to run");
    return NextResponse.json({ error: "not configured" }, { status: 503 });
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const result = await runCampaignTick();
  return NextResponse.json(result);
}
