import { NextResponse } from "next/server";
import { runBatchMatchForAllCVs } from "@/lib/matcher";
import { getSearchProfile } from "@/lib/profile";
import { runSources, serverSources } from "@/lib/sources";

export const dynamic = 'force-dynamic'; // prevent caching
export const maxDuration = 300;

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    console.error("[CRON] CRON_SECRET is not configured");
    return NextResponse.json({ error: "Cron is not configured" }, { status: 503 });
  }

  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    console.log("[CRON] Starting weekly job scraping...");
    
    await runSources(serverSources, await getSearchProfile());
    await runBatchMatchForAllCVs();
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("[CRON] Error during scraping:", error);
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Unknown cron scraping error",
    }, { status: 500 });
  }
}
