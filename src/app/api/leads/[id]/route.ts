import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { leads, leadEvents, visits, properties } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { calculateLeadScore, suggestTemperature } from "@/lib/lead-scoring";

const updateLeadSchema = z.object({
  fullName: z.string().trim().min(1).optional(),
  phone: z.string().trim().optional().nullable(),
  email: z.string().trim().email("Email inválido").optional().nullable().or(z.literal("")),
  budgetMinCents: z.number().int().min(0).optional().nullable(),
  budgetMaxCents: z.number().int().min(0).optional().nullable(),
  zoneInterest: z.string().trim().optional().nullable(),
  agentId: z.string().optional().nullable(),
  stageId: z.string().optional(),
  notes: z.string().trim().optional().nullable(),
});

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const lead = await db.select().from(leads).where(eq(leads.id, id)).get();
  if (!lead) {
    return NextResponse.json({ error: "Lead no encontrado" }, { status: 404 });
  }

  const events = await db.select().from(leadEvents).where(eq(leadEvents.leadId, id)).orderBy(desc(leadEvents.createdAt)).all();

  const leadVisits = await db
    .select({
      id: visits.id,
      scheduledAt: visits.scheduledAt,
      status: visits.status,
      propertyTitle: properties.title,
    })
    .from(visits)
    .leftJoin(properties, eq(visits.propertyId, properties.id))
    .where(eq(visits.leadId, id))
    .orderBy(desc(visits.scheduledAt))
    .all();

  return NextResponse.json({ ...lead, events, visits: leadVisits });
}

/** Recalcula score/temperatura a partir de los datos actuales del lead. */
async function refreshScore(leadId: string) {
  const lead = await db.select().from(leads).where(eq(leads.id, leadId)).get();
  if (!lead) return;

  const leadEventRows = await db.select({ id: leadEvents.id }).from(leadEvents).where(eq(leadEvents.leadId, leadId)).all();
  const eventCount = leadEventRows.length;
  const daysSinceLastContact = lead.lastContactAt
    ? Math.floor((Date.now() - lead.lastContactAt.getTime()) / 86_400_000)
    : null;

  const score = calculateLeadScore({
    hasPhone: !!lead.phone,
    hasEmail: !!lead.email,
    hasBudget: lead.budgetMinCents != null || lead.budgetMaxCents != null,
    eventCount,
    daysSinceLastContact,
  });

  await db.update(leads)
    .set({ score, temperature: suggestTemperature(score) })
    .where(eq(leads.id, leadId))
    .run();
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const existing = await db.select().from(leads).where(eq(leads.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Lead no encontrado" }, { status: 404 });
  }

  await db.update(leads)
    .set({
      ...(parsed.data.fullName !== undefined && { fullName: parsed.data.fullName }),
      ...(parsed.data.phone !== undefined && { phone: parsed.data.phone || null }),
      ...(parsed.data.email !== undefined && { email: parsed.data.email || null }),
      ...(parsed.data.budgetMinCents !== undefined && { budgetMinCents: parsed.data.budgetMinCents }),
      ...(parsed.data.budgetMaxCents !== undefined && { budgetMaxCents: parsed.data.budgetMaxCents }),
      ...(parsed.data.zoneInterest !== undefined && { zoneInterest: parsed.data.zoneInterest || null }),
      ...(parsed.data.agentId !== undefined && { agentId: parsed.data.agentId || null }),
      ...(parsed.data.stageId !== undefined && { stageId: parsed.data.stageId }),
      ...(parsed.data.notes !== undefined && { notes: parsed.data.notes || null }),
      updatedAt: new Date(),
    })
    .where(eq(leads.id, id))
    .run();

  await refreshScore(id);

  const updated = await db.select().from(leads).where(eq(leads.id, id)).get();
  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const existing = await db.select().from(leads).where(eq(leads.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Lead no encontrado" }, { status: 404 });
  }

  const hasVisits = await db.select({ id: visits.id }).from(visits).where(eq(visits.leadId, id)).get();
  if (hasVisits) {
    return NextResponse.json({ error: "No se puede eliminar un lead con visitas registradas" }, { status: 409 });
  }

  await db.delete(leadEvents).where(eq(leadEvents.leadId, id)).run();
  await db.delete(leads).where(eq(leads.id, id)).run();
  return NextResponse.json({ ok: true });
}
