import { db } from "@/db";
import { visits } from "@/db/schema";
import { and, eq, ne } from "drizzle-orm";

/** Pure interval-overlap check, split out from hasOverlap so it's testable
 * without spinning up the sqlite db. [aStart,aEnd) overlaps [bStart,bEnd). */
export function rangesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && aEnd > bStart;
}

/**
 * True if the given agent already has a non-cancelled visit whose time range
 * overlaps [scheduledAt, scheduledAt + durationMinutes). Excludes
 * `excludeVisitId` so a reschedule can check against every OTHER visit
 * without conflicting with itself. Visits with no agent assigned never
 * conflict (nothing to double-book). The overlap comparison itself runs in
 * JS since only `scheduledAt` + `durationMinutes` are stored (no `endAt`
 * column) — fine at demo scale (a handful of visits per agent).
 */
export async function hasOverlap(
  agentId: string | null,
  scheduledAt: Date,
  durationMinutes: number,
  excludeVisitId?: string
): Promise<boolean> {
  if (!agentId) return false;

  const endAt = new Date(scheduledAt.getTime() + durationMinutes * 60_000);

  const candidates = await db
    .select({ id: visits.id, scheduledAt: visits.scheduledAt, durationMinutes: visits.durationMinutes })
    .from(visits)
    .where(and(eq(visits.agentId, agentId), ne(visits.status, "cancelada")))
    .all();

  return candidates
    .filter((c) => c.id !== excludeVisitId)
    .some((c) => {
      const cEnd = new Date(c.scheduledAt.getTime() + c.durationMinutes * 60_000);
      return rangesOverlap(scheduledAt, endAt, c.scheduledAt, cEnd);
    });
}
