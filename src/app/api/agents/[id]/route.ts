import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { agents } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const updateAgentSchema = z.object({
  fullName: z.string().trim().min(1).optional(),
  email: z.string().trim().email("Email inválido").optional().nullable().or(z.literal("")),
  phone: z.string().trim().optional().nullable(),
  role: z.enum(["admin", "agent"]).optional(),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  active: z.boolean().optional(),
});

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateAgentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const existing = await db.select().from(agents).where(eq(agents.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Agente no encontrado" }, { status: 404 });
  }

  const updated = await db
    .update(agents)
    .set({
      ...(parsed.data.fullName !== undefined && { fullName: parsed.data.fullName }),
      ...(parsed.data.email !== undefined && { email: parsed.data.email || null }),
      ...(parsed.data.phone !== undefined && { phone: parsed.data.phone || null }),
      ...(parsed.data.role !== undefined && { role: parsed.data.role }),
      ...(parsed.data.color !== undefined && { color: parsed.data.color }),
      ...(parsed.data.active !== undefined && { active: parsed.data.active }),
    })
    .where(eq(agents.id, id))
    .returning()
    .get();

  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const existing = await db.select().from(agents).where(eq(agents.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Agente no encontrado" }, { status: 404 });
  }
  // Baja lógica: desactivar en vez de borrar, para no perder el histórico de
  // propiedades/leads/visitas/cierres ya asignados a este agente.
  await db.update(agents).set({ active: false }).where(eq(agents.id, id)).run();
  return NextResponse.json({ ok: true });
}
