import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { leads } from "@/db/schema";
import { eq } from "drizzle-orm";
import { matchPropertiesForLead } from "@/lib/property-matching";
import { explainMatches, isAIEnabled } from "@/lib/claude";
import type { Lead } from "@/types";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const lead = await db.select().from(leads).where(eq(leads.id, id)).get();
  if (!lead) {
    return NextResponse.json({ error: "Lead no encontrado" }, { status: 404 });
  }

  const matches = await matchPropertiesForLead(lead as unknown as Lead, 5);

  if (isAIEnabled() && matches.length > 0) {
    try {
      const reasons = await explainMatches({
        leadName: lead.fullName,
        operationType: lead.operationType,
        budgetMinCents: lead.budgetMinCents,
        budgetMaxCents: lead.budgetMaxCents,
        zoneInterest: lead.zoneInterest,
        candidates: matches.map((m) => ({
          id: m.property.id,
          title: m.property.title,
          city: m.property.city,
          priceCents: m.property.priceCents,
        })),
      });
      if (reasons) {
        return NextResponse.json({
          mode: "ai",
          matches: matches.map((m) => ({ ...m, reason: reasons[m.property.id] ?? null })),
        });
      }
    } catch {
      // Fall through to rule-based response below
    }
  }

  return NextResponse.json({
    mode: "rules",
    matches: matches.map((m) => ({ ...m, reason: null })),
  });
}
