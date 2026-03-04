import { NextRequest, NextResponse } from "next/server";
import { updateIssueDates, updateIssueMilestone } from "@/lib/linear";
import { isAdmin } from "@/lib/auth";
import { invalidateCache } from "@/lib/cache";

export async function PATCH(request: NextRequest) {
  // Auth check
  if (!isAdmin()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { changes } = body as {
      changes: Array<{
        issueId: string;
        field: "dueDate" | "startDate" | "milestone";
        newValue: string | null;
      }>;
    };

    if (!changes || !Array.isArray(changes)) {
      return NextResponse.json(
        { error: "Invalid request: changes array required" },
        { status: 400 }
      );
    }

    const results = [];
    for (const change of changes) {
      try {
        if (change.field === "milestone") {
          const result = await updateIssueMilestone(
            change.issueId,
            change.newValue
          );
          results.push({ issueId: change.issueId, ...result });
        } else {
          const result = await updateIssueDates(change.issueId, {
            [change.field]: change.newValue,
          });
          results.push({ issueId: change.issueId, ...result });
        }
      } catch (err: any) {
        results.push({
          issueId: change.issueId,
          success: false,
          error: err.message,
        });
      }
    }

    // Invalidate cache so next fetch gets updated data
    invalidateCache();

    const allSucceeded = results.every((r) => r.success);
    return NextResponse.json({
      results,
      allSucceeded,
    });
  } catch (error: any) {
    console.error("Update error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update" },
      { status: 500 }
    );
  }
}
