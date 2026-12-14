import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { visits, leads, properties } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { hasOverlap } from "@/lib/visits";

const createVisitSchema = z.object({
  leadId: z.string().min(1, "Selecciona un lead"),
  propertyId: z.string().min(1, "Selecciona una propiedad"),
  agentId: z.string().optional().nullable(),
  scheduledAt: z.string().min(1, "La fecha es obligatoria"),
  durationMinutes: z.number().int().min(5).default(30),
  notes: z.string().trim().optional().nullable(),
});

export async function GET() {
  const rows = await db
    .select({
      id: visits.id,
      scheduledAt: visits.scheduledAt,
      durationMinutes: visits.durationMinutes,
      status: visits.status,
      notes: visits.notes,
      agentId: visits.agentId,
      leadId: visits.leadId,
      propertyId: visits.propertyId,
      leadName: leads.fullName,
      propertyTitle: properties.title,
    })
    .from(visits)
    .leftJoin(leads, eq(visits.leadId, leads.id))
    .leftJoin(properties, eq(visits.propertyId, properties.id))
    .orderBy(desc(visits.scheduledAt))
    .all();

  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = createVisitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const scheduledAt = new Date(parsed.data.scheduledAt);

  if (await hasOverlap(parsed.data.agentId ?? null, scheduledAt, parsed.data.durationMinutes)) {
    return NextResponse.json(
      { error: "El agente ya tiene otra visita en ese horario" },
      { status: 409 }
    );
  }

  const now = new Date();
  const created = await db
    .insert(visits)
    .values({
      leadId: parsed.data.leadId,
      propertyId: parsed.data.propertyId,
      agentId: parsed.data.agentId || null,
      scheduledAt,
      durationMinutes: parsed.data.durationMinutes,
      notes: parsed.data.notes || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .get();

  return NextResponse.json(created, { status: 201 });
}
