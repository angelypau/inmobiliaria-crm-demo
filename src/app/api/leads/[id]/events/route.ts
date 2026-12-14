import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { leads, leadEvents } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { calculateLeadScore, suggestTemperature } from "@/lib/lead-scoring";

const createEventSchema = z.object({
  eventType: z.enum(["nota", "llamada", "email", "cambio_etapa", "visita"]),
  description: z.string().trim().min(1, "La descripción es obligatoria"),
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: leadId } = await params;
  const body = await request.json().catch(() => null);
  const parsed = createEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const lead = await db.select().from(leads).where(eq(leads.id, leadId)).get();
  if (!lead) {
    return NextResponse.json({ error: "Lead no encontrado" }, { status: 404 });
  }

  const now = new Date();
  const event = await db
    .insert(leadEvents)
    .values({ leadId, eventType: parsed.data.eventType, description: parsed.data.description, createdAt: now })
    .returning()
    .get();

  // Cada evento cuenta como contacto: refresca lastContactAt y recalcula el score.
  await db.update(leads).set({ lastContactAt: now, updatedAt: now }).where(eq(leads.id, leadId)).run();

  const leadEventRows = await db.select({ id: leadEvents.id }).from(leadEvents).where(eq(leadEvents.leadId, leadId)).all();
  const eventCount = leadEventRows.length;
  const score = calculateLeadScore({
    hasPhone: !!lead.phone,
    hasEmail: !!lead.email,
    hasBudget: lead.budgetMinCents != null || lead.budgetMaxCents != null,
    eventCount,
    daysSinceLastContact: 0,
  });
  await db.update(leads).set({ score, temperature: suggestTemperature(score) }).where(eq(leads.id, leadId)).run();

  return NextResponse.json(event, { status: 201 });
}
