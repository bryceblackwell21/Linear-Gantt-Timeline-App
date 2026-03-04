import { NextRequest, NextResponse } from "next/server";
import { fetchAllData } from "@/lib/linear";
import { transformToTimeline } from "@/lib/transform";
import { getCached, setCache, invalidateCache } from "@/lib/cache";
import type { TimelineData } from "@/lib/types";

const CACHE_KEY = "timeline_data";
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export async function GET(request: NextRequest) {
  const forceRefresh = request.nextUrl.searchParams.get("force") === "true";

  try {
    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cached = getCached<TimelineData>(CACHE_KEY);
      if (cached) {
        return NextResponse.json({ data: cached, fromCache: true });
      }
    } else {
      invalidateCache(CACHE_KEY);
    }

    // Fetch fresh data from Linear
    const { initiatives, projects } = await fetchAllData();
    const data = transformToTimeline(initiatives, projects);

    // Cache it
    setCache(CACHE_KEY, data, CACHE_TTL);

    return NextResponse.json({ data, fromCache: false });
  } catch (error: any) {
    console.error("Linear sync error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to sync with Linear" },
      { status: 500 }
    );
  }
}
