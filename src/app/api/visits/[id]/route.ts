import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { visits } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { hasOverlap } from "@/lib/visits";

const updateVisitSchema = z.object({
  scheduledAt: z.string().optional(),
  durationMinutes: z.number().int().min(5).optional(),
  agentId: z.string().optional().nullable(),
  status: z.enum(["agendada", "completada", "cancelada", "no_show"]).optional(),
  notes: z.string().trim().optional().nullable(),
});

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateVisitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const existing = await db.select().from(visits).where(eq(visits.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Visita no encontrada" }, { status: 404 });
  }

  const scheduledAt = parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : existing.scheduledAt;
  const durationMinutes = parsed.data.durationMinutes ?? existing.durationMinutes;
  const agentId = parsed.data.agentId !== undefined ? parsed.data.agentId : existing.agentId;
  const rescheduling = parsed.data.scheduledAt !== undefined || parsed.data.durationMinutes !== undefined || parsed.data.agentId !== undefined;

  if (rescheduling && (await hasOverlap(agentId, scheduledAt, durationMinutes, id))) {
    return NextResponse.json({ error: "El agente ya tiene otra visita en ese horario" }, { status: 409 });
  }

  const updated = await db
    .update(visits)
    .set({
      ...(parsed.data.scheduledAt !== undefined && { scheduledAt }),
      ...(parsed.data.durationMinutes !== undefined && { durationMinutes }),
      ...(parsed.data.agentId !== undefined && { agentId: parsed.data.agentId || null }),
      ...(parsed.data.status !== undefined && { status: parsed.data.status }),
      ...(parsed.data.notes !== undefined && { notes: parsed.data.notes || null }),
      updatedAt: new Date(),
    })
    .where(eq(visits.id, id))
    .returning()
    .get();

  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const existing = await db.select().from(visits).where(eq(visits.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Visita no encontrada" }, { status: 404 });
  }
  await db.delete(visits).where(eq(visits.id, id)).run();
  return NextResponse.json({ ok: true });
}
